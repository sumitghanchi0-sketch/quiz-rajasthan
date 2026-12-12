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
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Admin Login

The Admin Panel at `/admin` uses Netlify Identity. The first administrator needs an Identity invitation and the `admin` role. Once invited, open the email link on the published site to set a password, then sign in. Use **Forgot password?** on the sign-in page to change or reset the password by email.

The admin session check controls access to the panel. Firestore access rules are configured separately and are not changed by this login.

