# Image to HTTPS URL

Upload any image and get a real public `https://` link powered by imgbb.

## Deploy to Vercel

1. Push this folder to GitHub
2. Go to vercel.com → New Project → Import your repo
3. In **Environment Variables**, add:
   - Key: `VITE_IMGBB_API_KEY`
   - Value: your imgbb API key
4. Click **Deploy** ✅

## Local Development

```bash
npm install
npm run dev
```

## Tech
- React + Vite
- imgbb API for image hosting
