# StudyBuddy App — Setup Guide

## What this is
A React Native + Expo app that runs on iOS and as a website. Each user brings their own OpenAI API key — nothing is stored on any server.

---

## Step 1: Install Node.js
Download and install from https://nodejs.org (choose the LTS version).

---

## Step 2: Install dependencies
Open Terminal, navigate to this folder, and run:
```
npm install
```

---

## Step 3: Run it locally

**Web (in your browser):**
```
npm run web
```
Then open http://localhost:8081 in your browser.

**iOS (requires a Mac with Xcode, or the Expo Go app on your phone):**
```
npm run ios
```

---

## Step 4: Deploy the web version (free, real URL)

1. Sign up at https://vercel.com (free)
2. Sign up at https://github.com (free)
3. Push this folder to a GitHub repository
4. In Vercel, click "Add New Project" and import your GitHub repo
5. Set the build command to: `npm run build:web`
6. Set the output directory to: `dist`
7. Click Deploy — you'll get a real URL instantly

---

## Step 5: Publish to iOS App Store (optional, requires $99/yr Apple Developer account)

1. Sign up at https://developer.apple.com
2. Install EAS CLI: `npm install -g eas-cli`
3. Run: `eas build --platform ios`
4. Submit via: `eas submit --platform ios`

---

## API Key
Each user enters their own OpenAI API key in the Settings screen (⚙️). Keys are stored locally on each user's device and sent directly to OpenAI — never to any server.
