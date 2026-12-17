LatentBridge Recruitment Report - live mirror site (Next.js)

HOW TO DEPLOY ON VERCEL (about 5 minutes)
1. Unzip this folder. From a terminal in it:  npm i -g vercel  then  vercel --prod
   (or push the folder to a GitHub repo and import it at vercel.com/new)
2. In Vercel > Project > Settings > Environment Variables, add the 6 values from
   lb-site-passwords-and-env.txt (Production). Redeploy once after adding them.
3. In Vercel > Project > Settings > Deployment Protection, set "Vercel Authentication"
   to Disabled, so people reach the site's own password page.
4. Open the site, sign in with the ADMIN password, click "Update data", choose your saved
   Daily Recruitment Report .xlsm. Share the link and the VIEW password with others.

DATABASE: open the Supabase project > SQL Editor, paste schema.sql and run it once. In Project Settings > API copy the project URL and the publishable (anon) key into SUPABASE_URL and SUPABASE_KEY.
