# How to Test Kube Credential - Step by Step Guide

## 🚀 Quick Start (3 Easy Steps)

### Step 1: Check Services are Running

You should have 3 terminal windows with these services running:
- **Terminal 1:** Issuer service on port 4000
- **Terminal 2:** Verifier service on port 5001
- **Terminal 3:** Frontend on port 3000

If not running, start them:
```bash
# Terminal 1
cd backend/issuer
npm run dev

# Terminal 2
cd backend/verifier
PORT=5001 npm run dev

# Terminal 3
cd frontend
npm run dev
```

### Step 2: Open Your Browser

Go to: **http://localhost:3000**

You should see the Kube Credential UI with a beautiful purple gradient background.

### Step 3: Test Credential Issuance & Verification

Follow the visual guide below! 👇

---

## 🎨 Visual Testing Guide

### Test 1: Issue Your First Credential

1. **You're on the "Issue Credential" page by default**

2. **Click the "Load Sample Credential" button** (gray button below the textarea)
   - This will auto-fill a sample credential for you:
   ```json
   {
     "type": "UniversityDegree",
     "holder": "John Doe",
     "degree": "Bachelor of Science",
     "university": "Tech University",
     "year": 2024
   }
   ```

3. **Click the purple "Issue Credential" button**

4. **You should see a SUCCESS message** showing:
   - ✅ Green box appears
   - Message: "credential issued by lokeshs-MacBook-Air.local" (or your computer name)
   - **Worker ID** (which computer/pod issued it)
   - **Credential ID** (a UUID like: `23dc2158-f06b-42ed-a0d5-a1c068551a64`)
   - **Timestamp** (when it was issued)

5. **IMPORTANT: Copy the entire response** - you'll need it for verification!

---

### Test 2: Try to Issue the SAME Credential Again (Duplicate Test)

1. **Click "Load Sample Credential" again** (same data)

2. **Click "Issue Credential"**

3. **You should see a BLUE info box** saying:
   - "credential already issued by [worker-name]"
   - Same Credential ID as before
   - Same timestamp as before
   - ✅ This proves duplicate detection works!

---

### Test 3: Verify a Credential

1. **Click "Verify Credential" link** at the top of the page

2. **You're now on the Verify page**

3. **Paste the credential response you copied earlier** into the textarea
   - It should include the `credentialId`, `worker`, and `issuedAt` fields

4. **Click the purple "Verify Credential" button**

5. **You should see:**
   - ✅ Green box with "✓ Valid Credential"
   - Verified By: (which verifier worker checked it)
   - Verified At: (timestamp of verification)
   - Original issue details (Credential ID, Issued By, Issued At)

---

### Test 4: Try an Invalid Credential

1. **Still on the Verify page**

2. **Enter this fake credential:**
   ```json
   {
     "type": "FakeDegree",
     "holder": "Fake Person"
   }
   ```
   (Note: No `credentialId` field!)

3. **Click "Verify Credential"**

4. **You should see:**
   - ❌ Red box with "✗ Invalid Credential"
   - Message: "credential not found or invalid"
   - Verified By: (worker that checked it)
   - Verified At: (timestamp)

---

## 🧪 Alternative: Test Using curl (Command Line)

If you prefer testing via command line:

### Test the Issuer API:

```bash
# 1. Health check
curl http://localhost:4000/healthz

# Expected: {"status":"ok","worker":"your-computer-name"}

# 2. Issue a credential
curl -X POST http://localhost:4000/issue \
  -H "Content-Type: application/json" \
  -d '{
    "type": "UniversityDegree",
    "holder": "John Doe",
    "degree": "Bachelor of Science",
    "university": "Tech University",
    "year": 2024
  }'

# Expected:
# {
#   "status": "ok",
#   "message": "credential issued by [worker]",
#   "worker": "your-computer",
#   "credentialId": "some-uuid-here",
#   "issuedAt": "2024-10-06T..."
# }

# 3. Try issuing the SAME credential again (duplicate test)
curl -X POST http://localhost:4000/issue \
  -H "Content-Type: application/json" \
  -d '{
    "type": "UniversityDegree",
    "holder": "John Doe",
    "degree": "Bachelor of Science",
    "university": "Tech University",
    "year": 2024
  }'

# Expected:
# {
#   "status": "already_issued",
#   "message": "credential already issued by [worker]",
#   ...same credential ID and timestamp as before...
# }
```

### Test the Verifier API:

```bash
# 1. Health check
curl http://localhost:5001/healthz

# Expected: {"status":"ok","worker":"your-computer-name"}

# 2. Verify a credential (use the credentialId from issuer response)
curl -X POST http://localhost:5001/verify \
  -H "Content-Type: application/json" \
  -d '{
    "credentialId": "paste-the-id-from-issue-response",
    "worker": "your-worker-name",
    "issuedAt": "2024-10-06T..."
  }'

# Expected:
# {
#   "status": "ok",
#   "valid": true,
#   "message": "credential verified by [verifier-worker]",
#   "worker": "verifier-worker-name",
#   "verifiedAt": "2024-10-06T...",
#   "credentialId": "same-id",
#   "issuedBy": "issuer-worker",
#   "issuedAt": "original-timestamp"
# }

# 3. Try verifying an invalid credential (missing credentialId)
curl -X POST http://localhost:5001/verify \
  -H "Content-Type: application/json" \
  -d '{
    "type": "FakeCredential",
    "data": "invalid"
  }'

# Expected:
# {
#   "status": "ok",
#   "valid": false,
#   "message": "credential not found or invalid, checked by [worker]",
#   ...
# }
```

---

## 🧪 Run Unit Tests

```bash
# Test Issuer Service
cd backend/issuer
npm test

# Test Verifier Service
cd backend/verifier
npm test
```

You should see:
```
PASS src/__tests__/server.test.ts
  ✓ All tests passing (green checkmarks)

Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
```

---

## 📸 What You Should See (Screenshots Guide)

### 1. Issue Credential Page
```
┌─────────────────────────────────────────┐
│  🔐 Kube Credential                     │
│  [Issue Credential] [Verify Credential] │
└─────────────────────────────────────────┘

Issue Credential
Enter credential data in JSON format

┌─────────────────────────────────────────┐
│ {                                       │
│   "type": "UniversityDegree",          │
│   "holder": "John Doe",                │
│   ...                                  │
│ }                                       │
└─────────────────────────────────────────┘

[Load Sample Credential]

[     Issue Credential     ] ← Click this

✅ Success Message Here
   Worker: lokeshs-MacBook-Air.local
   Credential ID: 23dc2158-...
   Issued At: Oct 6, 2024...
```

### 2. Verify Credential Page
```
┌─────────────────────────────────────────┐
│  🔐 Kube Credential                     │
│  [Issue Credential] [Verify Credential] │
└─────────────────────────────────────────┘

Verify Credential
Enter credential data to verify

┌─────────────────────────────────────────┐
│ {                                       │
│   "credentialId": "23dc2158-...",      │
│   "worker": "issuer-local",            │
│   "issuedAt": "2024-10-06..."          │
│ }                                       │
└─────────────────────────────────────────┘

[Load Sample Format]

[    Verify Credential    ] ← Click this

✅ ✓ Valid Credential
   Verified By: lokeshs-MacBook-Air.local
   Verified At: Oct 6, 2024...
   Credential ID: 23dc2158-...
   Issued By: lokeshs-MacBook-Air.local
   Issued At: Oct 6, 2024...
```

---

## 🎯 Testing Checklist

Use this checklist to verify everything works:

- [ ] **Services Running**
  - [ ] Issuer service running on port 4000
  - [ ] Verifier service running on port 5001
  - [ ] Frontend running on port 3000

- [ ] **Frontend UI Tests**
  - [ ] Can access http://localhost:3000
  - [ ] Beautiful purple gradient shows
  - [ ] Navigation between pages works
  - [ ] "Load Sample Credential" button works

- [ ] **Issue Credential Tests**
  - [ ] Can issue a new credential
  - [ ] Receives credential ID, worker name, timestamp
  - [ ] Duplicate detection works (try issuing same credential twice)

- [ ] **Verify Credential Tests**
  - [ ] Can verify a valid credential
  - [ ] Shows verification details (worker, timestamp)
  - [ ] Invalid credentials are rejected

- [ ] **API Tests (curl)**
  - [ ] Issuer health check works
  - [ ] Verifier health check works
  - [ ] Can issue via API
  - [ ] Can verify via API

- [ ] **Unit Tests**
  - [ ] Issuer tests pass (7/7)
  - [ ] Verifier tests pass (7/7)

---

## ❓ Troubleshooting

### Problem: Page won't load (localhost:3000)

**Solution:**
```bash
# Check if frontend is running
lsof -i :3000

# If not, start it
cd frontend
npm run dev
```

### Problem: "Failed to fetch" error when issuing/verifying

**Solution:**
```bash
# Check if backend services are running
lsof -i :4000  # Issuer
lsof -i :5001  # Verifier

# Start them if needed
cd backend/issuer && npm run dev
cd backend/verifier && PORT=5001 npm run dev
```

### Problem: Port 5000 already in use

**Solution:** We're using port 5001 instead. Make sure you start verifier with:
```bash
PORT=5001 npm run dev
```

### Problem: Invalid JSON error

**Solution:** Make sure your JSON is properly formatted:
- Use double quotes for keys and strings
- No trailing commas
- Click "Load Sample Credential" to see correct format

---

## 🎉 Success!

If you completed all the tests above, congratulations! Your Kube Credential system is working perfectly!

**You've successfully:**
- ✅ Issued credentials with unique IDs
- ✅ Detected duplicate credentials
- ✅ Verified valid credentials
- ✅ Rejected invalid credentials
- ✅ Tracked worker IDs
- ✅ Logged timestamps

**Ready for AWS deployment!** 🚀
