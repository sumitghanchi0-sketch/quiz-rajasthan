<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/7ce107da-e976-49fb-a85a-3ad293160dab

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`

## Admin Login

The Admin Panel at `/admin` uses Netlify Identity. The first administrator needs an Identity invitation and the `admin` role. Once invited, open the email link on the published site to set a password, then sign in. Use **Forgot password?** on the sign-in page to change or reset the password by email.

The admin session check controls access to the panel. Firestore access rules are configured separately and are not changed by this login.

Paper extraction is available to signed-in admins on Netlify deploys. The `process-paper` function reads the existing `VITE_GEMINI_API_KEY` from the Functions environment; Vite does not expose that variable to the browser. Upload a PDF and a JPG, PNG, or WebP answer key totaling no more than 4 MB. Use a Deploy Preview to verify the signed-in extraction flow.

