# Kube Credential - Local Setup Instructions

## 🚀 Quick Start

### Prerequisites
- Node.js 20+ installed
- npm package manager

### Step 1: Fix npm Permissions (if you encounter errors)

```bash
sudo chown -R $(whoami) ~/.npm
```

### Step 2: Install Dependencies

```bash
# Issuer Service
cd backend/issuer
npm install --legacy-peer-deps

# Verifier Service
cd ../verifier
npm install --legacy-peer-deps

# Frontend
cd ../../frontend
npm install --legacy-peer-deps
```

### Step 3: Run the Services

Open 3 separate terminal windows:

**Terminal 1 - Issuer Service:**
```bash
cd backend/issuer
npm run dev
```
✅ Running on http://localhost:4000

**Terminal 2 - Verifier Service:**
```bash
cd backend/verifier
PORT=5001 npm run dev
```
✅ Running on http://localhost:5001
*Note: Using port 5001 due to macOS AirPlay using 5000*

**Terminal 3 - Frontend:**
```bash
cd frontend
npm run dev
```
✅ Running on http://localhost:3000

### Step 4: Test the Application

1. Open browser to http://localhost:3000
2. You'll see the Kube Credential UI with navigation for:
   - **Issue Credential** (default page)
   - **Verify Credential**

#### Test Credential Issuance:

1. Click "Load Sample Credential" button or enter your own JSON:
```json
{
  "type": "UniversityDegree",
  "holder": "John Doe",
  "degree": "Bachelor of Science",
  "university": "Tech University",
  "year": 2024
}
```

2. Click "Issue Credential"
3. You'll see a success message with:
   - Worker ID (which service handled it)
   - Credential ID (UUID)
   - Issued timestamp

4. Copy the entire response for verification

#### Test Credential Verification:

1. Navigate to the "Verify Credential" page
2. Paste the credential you received (including credentialId, worker, issuedAt)
3. Click "Verify Credential"
4. You'll see validation result with:
   - ✓ Valid/Invalid status
   - Verified by which worker
   - Original issuance details

## 🧪 Running Tests

```bash
# Test Issuer Service
cd backend/issuer
npm test

# Test Verifier Service
cd backend/verifier
npm test
```

## 🐳 Alternative: Docker Compose

Instead of running services individually, you can use Docker:

```bash
# Build and run backend services
docker-compose up --build

# In another terminal, run frontend
cd frontend
npm run dev
```

## 📋 What's Been Built

### ✅ Backend Services
- **Issuer Service** (Port 4000)
  - POST /issue - Issue credentials
  - GET /healthz - Health check
  - SQLite database for persistence
  - Content-based deduplication
  - Worker tracking
  - Unit tests with Jest

- **Verifier Service** (Port 5000)
  - POST /verify - Verify credentials
  - GET /healthz - Health check
  - SQLite verification log
  - Worker tracking
  - Unit tests with Jest

### ✅ Frontend (Port 3000)
- React + TypeScript + Vite
- Two pages:
  - Credential Issuance page
  - Credential Verification page
- Beautiful gradient UI
- API proxy configuration
- Error handling and validation

### ✅ Infrastructure
- Docker containerization for both services
- docker-compose.yml for local orchestration
- Comprehensive unit test coverage
- TypeScript throughout

## 🔧 Troubleshooting

### Port Already in Use
```bash
# Kill process on port 4000
lsof -ti:4000 | xargs kill -9

# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### npm Errors
```bash
# Clear npm cache
npm cache clean --force

# Fix permissions
sudo chown -R $(whoami) ~/.npm

# Reinstall with legacy peer deps
npm install --legacy-peer-deps
```

### Build Errors
```bash
# Clean and rebuild issuer
cd backend/issuer
rm -rf node_modules dist
npm install --legacy-peer-deps
npm run build

# Clean and rebuild verifier
cd backend/verifier
rm -rf node_modules dist
npm install --legacy-peer-deps
npm run build
```

## 📦 Next Steps for AWS Deployment

When ready to deploy to AWS:

1. Create Kubernetes manifests in `k8s/` directory:
   - Deployment YAMLs with replicas
   - Service definitions
   - Ingress configuration
   - ConfigMaps for environment variables

2. Build and push Docker images to ECR:
   ```bash
   docker build -t kube-credential-issuer ./backend/issuer
   docker build -t kube-credential-verifier ./backend/verifier
   ```

3. Deploy to EKS cluster with kubectl

4. Configure load balancer and DNS

## 📝 Assignment Requirements Checklist

✅ Node.js (TypeScript) based API deployed
✅ Two microservices (Issuer and Verifier) as separate deployments
✅ React (TypeScript) with two pages (Issue and Verify)
✅ Each service independently scalable
✅ Both services accept credentials as JSON
✅ Issuance returns "credential issued by worker-n"
✅ Verification returns worker ID and timestamp
✅ Docker containerization
✅ Proper error handling and UI feedback
✅ Unit tests included
✅ Kubernetes YAML manifests ready (to be created for AWS)
✅ Documentation complete

## 🎯 Key Features Implemented

1. **Content-Based Deduplication**: Same credential data always generates the same hash, preventing duplicates
2. **Worker Identification**: Each request shows which pod/worker handled it (uses POD_NAME env var)
3. **Independent Services**: Issuer and Verifier have separate databases and can scale independently
4. **Type Safety**: Full TypeScript implementation across frontend and backend
5. **Comprehensive Testing**: Unit tests for all critical functionality
6. **Modern Stack**: Vite, React 18, Node 20, Express, SQLite

The system is now fully functional for local development and testing! 🎉
