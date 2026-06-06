import express from 'express';
import { createServer as createViteServer } from 'vite';
import Stripe from 'stripe';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import path from 'path';
import dotenv from 'dotenv';
import fs from 'fs';
import nodemailer from 'nodemailer';
import { createProxyMiddleware } from 'http-proxy-middleware';

dotenv.config();

// Initialize Firebase Admin
let firestoreDbId = '(default)';
let firebaseAuthDomain = '';
try {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (config.firestoreDatabaseId) {
      firestoreDbId = config.firestoreDatabaseId;
    }
    if (config.authDomain) {
      firebaseAuthDomain = config.authDomain;
    }
    admin.initializeApp({
      projectId: config.projectId
    });
    console.log('Firebase Admin initialized with projectId:', config.projectId);
  } else {
    admin.initializeApp();
    console.log('Firebase Admin initialized without config');
  }
} catch (e) {
  console.error('Firebase Admin initialization error', e);
}

const app = express();
const PORT = 3000;

// Proxy Firebase Auth requests to solve mobile browser cross-domain issues
if (firebaseAuthDomain) {
  app.use('/__/auth', createProxyMiddleware({
    target: `https://${firebaseAuthDomain}`,
    changeOrigin: true,
    pathRewrite: {
      '^/__/auth': '/__/auth'
    }
  }));
}

app.use(express.json());

// Email Notification Setup
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER || 'happybacknew33@gmail.com', // fallback to hardcoded email if env not set
    pass: process.env.SMTP_PASS || 'yyro tmvq rgjh gkja', // fallback to hardcoded password if env not set
  },
});

async function notifyAdmin(subject: string, text: string) {
  const user = process.env.SMTP_USER || 'happybacknew33@gmail.com';
  const pass = process.env.SMTP_PASS || 'yyro tmvq rgjh gkja';
  
  if (!user || !pass) {
    console.log('Email notification skipped (SMTP_USER or SMTP_PASS not set):', subject);
    return;
  }
  try {
    await transporter.sendMail({
      from: `"系統通知" <${user}>`,
      to: 'happybacknew33@gmail.com',
      subject: subject,
      text: text,
    });
    console.log('Admin notification sent:', subject);
  } catch (error) {
    console.error('Failed to send admin notification:', error);
  }
}

const PLANS: Record<number, { name: string, price: number, desc: string }> = {
  1: { name: '1天衝刺方案 (專業版)', price: 14900, desc: '解鎖所有實戰測驗與進階功能' },
  3: { name: '3天速成方案 (專業版)', price: 29900, desc: '適合考前週末衝刺，針對弱點題型加強記憶' },
  7: { name: '7天密集方案 (專業版)', price: 49900, desc: '適合考前一週密集訓練，完整掌握各類題型與法規' },
  30: { name: '30天穩紮穩打 (專業版)', price: 89900, desc: '適合提早準備，從容應對，確保萬無一失' },
};

let stripeClient: Stripe | null = null;
function getStripe() {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is required');
    // @ts-ignore - Stripe v20 requires apiVersion
    stripeClient = new Stripe(key, { apiVersion: '2024-06-20' });
  }
  return stripeClient;
}

app.post('/api/notify-registration', async (req, res) => {
  try {
    const { email, displayName } = req.body;
    await notifyAdmin(
      '🎉 新用戶註冊通知',
      `有新用戶註冊了您的網站！\n\n名稱：${displayName || '未提供'}\nEmail：${email || '未提供'}\n註冊時間：${new Date().toLocaleString('zh-TW')}`
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to notify' });
  }
});

app.post('/api/create-checkout-session', async (req, res) => {
  try {
    const { userId, days = 1 } = req.body;
    if (!userId) return res.status(400).json({ error: 'User ID is required' });

    const plan = PLANS[days as number];
    if (!plan) return res.status(400).json({ error: 'Invalid plan' });

    const stripe = getStripe();
    
    // Get the origin from the request headers to construct the success/cancel URLs
    const origin = req.headers.origin || req.headers.referer?.replace(/\/$/, '') || `http://localhost:${PORT}`;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'twd',
            product_data: {
              name: plan.name,
              description: plan.desc,
            },
            unit_amount: plan.price,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${origin}/?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?canceled=true`,
      client_reference_id: userId,
      metadata: {
        userId: userId,
        days: days.toString()
      }
    });

    res.json({ url: session.url });
  } catch (error: any) {
    console.error('Stripe error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/verify-session', async (req, res) => {
  try {
    const { session_id } = req.body;
    if (!session_id) return res.status(400).json({ error: 'Session ID is required' });

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(session_id);

    if (session.payment_status === 'paid') {
      const userId = session.client_reference_id;
      const days = parseInt(session.metadata?.days || '1', 10);

      if (userId) {
        // Update Firestore
        const db = getFirestore(firestoreDbId);
        
        // Fetch current user data to check if they already have an active subscription
        const userRef = db.collection('users').doc(userId);
        const userDoc = await userRef.get();
        const userData = userDoc.data();
        
        // Prevent duplicate processing
        if (userData?.processedSessions?.includes(session_id)) {
          return res.json({ success: true, isPro: true, message: 'Already processed' });
        }
        
        let proUntil = new Date();
        if (userData?.proUntil) {
          const currentProUntil = new Date(userData.proUntil);
          // If current subscription is still active, extend from that date
          if (currentProUntil > proUntil) {
            proUntil = currentProUntil;
          }
        }
        
        // Add the purchased days
        proUntil.setDate(proUntil.getDate() + days);

        const amountTotal = session.amount_total || 0;

        await userRef.update({
          isPro: true,
          proUntil: proUntil.toISOString(),
          lastPaymentAmount: amountTotal,
          lastPaymentDays: days,
          lastPaymentDate: new Date().toISOString(),
          processedSessions: admin.firestore.FieldValue.arrayUnion(session_id)
        });
        
        // Notify Admin
        await notifyAdmin(
          '💰 新付費訂單通知',
          `有用戶購買了專業版方案！\n\n用戶 Email：${userData?.email || '未提供'}\n用戶名稱：${userData?.displayName || '未提供'}\n購買方案：${days} 天\n付款金額：NT$ ${amountTotal / 100}\n到期日：${proUntil.toLocaleString('zh-TW')}`
        );

        return res.json({ success: true, isPro: true });
      }
    }
    res.json({ success: false });
  } catch (error: any) {
    console.error('Verify error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/sync-payments', async (req, res) => {
  try {
    const stripe = getStripe();
    const sessions = await stripe.checkout.sessions.list({ limit: 100 });
    const db = getFirestore(firestoreDbId);
    let syncedCount = 0;

    for (const session of sessions.data) {
      if (session.payment_status === 'paid') {
        const userId = session.client_reference_id || session.metadata?.userId;
        if (!userId) continue;
        
        const userRef = db.collection('users').doc(userId);
        const userDoc = await userRef.get();
        const userData = userDoc.data();
        
        if (userData?.processedSessions?.includes(session.id)) continue;

        const days = parseInt(session.metadata?.days || '1', 10);
        let proUntil = new Date(session.created * 1000);
        
        if (userData?.proUntil) {
          const currentProUntil = new Date(userData.proUntil);
          if (currentProUntil > proUntil) {
            proUntil = currentProUntil;
          }
        }
        
        proUntil.setDate(proUntil.getDate() + days);
        const amountTotal = session.amount_total || 0;

        await userRef.update({
          isPro: true,
          proUntil: proUntil.toISOString(),
          lastPaymentAmount: amountTotal,
          lastPaymentDays: days,
          lastPaymentDate: new Date(session.created * 1000).toISOString(),
          processedSessions: admin.firestore.FieldValue.arrayUnion(session.id)
        });
        
        syncedCount++;
      }
    }
    res.json({ success: true, syncedCount });
  } catch (error: any) {
    console.error('Sync error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/revoke-pro', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'User ID is required' });

    const db = getFirestore(firestoreDbId);
    const userRef = db.collection('users').doc(userId);
    await userRef.update({
      isPro: false,
      proUntil: admin.firestore.FieldValue.delete()
    });

    res.json({ success: true });
  } catch (error: any) {
    console.error('Revoke error:', error);
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
