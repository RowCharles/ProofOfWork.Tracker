# Deploy ProofOfWork.Tracker to Render.com

This guide will help you deploy your Bitcoin mining dashboard to Render.com.

## Prerequisites

- A GitHub account (to host your code)
- A Render.com account (free tier available)

## Step 1: Push Your Code to GitHub

1. Create a new repository on GitHub
2. Push this project to your GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```

## Step 2: Create a PostgreSQL Database on Render

1. Log in to [Render.com](https://render.com)
2. Click **"New"** → **"PostgreSQL"**
3. Configure your database:
   - **Name**: `proofofwork-db` (or any name you prefer)
   - **Database**: `mining_dashboard`
   - **User**: (auto-generated)
   - **Region**: Choose closest to your users
   - **Instance Type**: Free tier is fine for testing
4. Click **"Create Database"**
5. **Important**: Copy the **"Internal Database URL"** - you'll need this in the next step

## Step 3: Deploy Your Web Service

1. In Render dashboard, click **"New"** → **"Web Service"**
2. Connect your GitHub repository
3. Configure the web service:
   - **Name**: `proofofwork-tracker`
   - **Region**: Same as your database
   - **Branch**: `main`
   - **Root Directory**: (leave blank)
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: (auto-detected from Procfile) `gunicorn app:app --bind 0.0.0.0:$PORT --workers=2 --threads=2 --timeout=120`
   - **Instance Type**: Free tier available

4. **Add Environment Variable**:
   - Click **"Advanced"** → **"Add Environment Variable"**
   - Key: `DATABASE_URL`
   - Value: Paste the **Internal Database URL** you copied in Step 2

5. Click **"Create Web Service"**

## Step 4: Wait for Deployment

Render will:
1. Clone your repository
2. Install dependencies from `requirements.txt`
3. Start your app with Gunicorn
4. Assign you a public URL (e.g., `https://proofofwork-tracker.onrender.com`)

This usually takes 2-3 minutes for the first deployment.

## Step 5: Access Your Live App

Once deployment is complete:
- Your app will be live at the URL shown in the Render dashboard
- The URL will look like: `https://your-app-name.onrender.com`
- Click the URL to see your Bitcoin mining dashboard live!

## Features Included

Your deployed app includes:
- ✅ Multi-pool mining statistics (CKPool, ViaBTC, Braiins, Kano)
- ✅ Real-time Bitcoin network health monitoring
- ✅ Solo mining odds calculator
- ✅ Revenue & breakeven calculator
- ✅ BTC price tracker (USD/EUR)
- ✅ Best-share tracker with PostgreSQL persistence
- ✅ Responsive mobile design
- ✅ Day/Night theme toggle
- ✅ Auto-refresh functionality

## Monitoring & Logs

- **View Logs**: In Render dashboard → Your service → "Logs" tab
- **Restart**: Click "Manual Deploy" → "Clear build cache & deploy"
- **Health Check**: Your app includes a `/` endpoint that Render monitors automatically

## Free Tier Limitations

- **Web Service**: 750 hours/month (enough for 24/7 operation)
- **Database**: 1GB storage, 97 hours/month (spins down after 90 days of inactivity)
- **Note**: On free tier, the app may spin down after 15 minutes of inactivity. First request after spin-down takes 30-60 seconds to wake up.

## Upgrading (Optional)

For production use, consider:
- Upgrading to paid tier ($7/month) for always-on service
- Enabling **Auto-Deploy** to automatically deploy on git push
- Adding a custom domain

## Troubleshooting

**App won't start?**
- Check the "Logs" tab in Render dashboard
- Verify `DATABASE_URL` environment variable is set correctly
- Make sure all files are committed to GitHub

**Database connection error?**
- Use the **Internal Database URL** (not External)
- Ensure the database region matches your web service region

**502 Bad Gateway?**
- This is normal during initial deployment (2-3 minutes)
- On free tier, first request after inactivity takes time to wake up

## Support

- [Render Documentation](https://render.com/docs)
- [Render Community](https://community.render.com)

---

**That's it!** Your Bitcoin mining dashboard is now live on the internet! 🚀


git config --global user.name "RowCharles"
git config --global user.email "charlierowrowland@gmail.com"

