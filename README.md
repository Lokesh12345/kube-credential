# Kube Credential

A microservice-based credential issuance and verification system with Node.js backend and React frontend.

**Author:** Lokesh
**Email:** lloke63@gmail.com

## Overview

Kube Credential is a distributed system for issuing and verifying digital credentials. It consists of:
- **Issuer Service** - Issues credentials and prevents duplicates using content-based hashing
- **Verifier Service** - Verifies issued credentials and logs verification attempts
- **Frontend** - React-based UI for credential issuance and verification

## Features

✅ Microservice architecture with independent scalability
✅ Content-based deduplication (same credential data = same credential)
✅ Worker identification for tracking which pod handled requests
✅ SQLite persistence for each service
✅ Comprehensive unit tests with Jest
✅ Docker containerization
✅ Docker Compose for local development
✅ TypeScript throughout (backend and frontend)

## Architecture

```
┌─────────────┐      ┌──────────────────┐      ┌───────────────────┐
│   Frontend  │─────▶│  Issuer Service  │      │ Verifier Service  │
│  (React)    │      │  (Node/TS/SQLite)│      │ (Node/TS/SQLite)  │
│  Port 3000  │      │    Port 4000     │      │    Port 5000      │
└─────────────┘      └──────────────────┘      └───────────────────┘
                              │                          │
                              ▼                          ▼
                        [credentials.db]          [verification_log.db]
```

## Prerequisites

- Node.js 20+ (LTS)
- npm or yarn
- Docker & Docker Compose (optional, for containerized deployment)

## Project Structure

```
kube-credential/
├── backend/
│   ├── issuer/              # Credential Issuance Service
│   │   ├── src/
│   │   │   ├── server.ts    # Express API
│   │   │   ├── db.ts        # SQLite database layer
│   │   │   └── __tests__/   # Unit tests
│   │   ├── Dockerfile
│   │   └── package.json
│   └── verifier/            # Credential Verification Service
│       ├── src/
│       │   ├── server.ts    # Express API
│       │   ├── db.ts        # SQLite database layer
│       │   └── __tests__/   # Unit tests
│       ├── Dockerfile
│       └── package.json
├── frontend/                # React Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── IssuerPage.tsx
│   │   │   └── VerifierPage.tsx
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── k8s/                     # Kubernetes manifests (for AWS deployment)
├── docker-compose.yml       # Local development setup
└── README.md
```

## Local Development Setup

### Option 1: Run Services Individually

1. **Fix npm cache permissions (if needed):**
   ```bash
   sudo chown -R $(whoami) ~/.npm
   ```

2. **Install dependencies:**
   ```bash
   # Issuer service
   cd backend/issuer
   npm install --legacy-peer-deps

   # Verifier service
   cd ../verifier
   npm install --legacy-peer-deps

   # Frontend
   cd ../../frontend
   npm install --legacy-peer-deps
   ```

3. **Run services (in separate terminals):**
   ```bash
   # Terminal 1 - Issuer
   cd backend/issuer
   npm run dev
   # Runs on http://localhost:4000

   # Terminal 2 - Verifier
   cd backend/verifier
   npm run dev
   # Runs on http://localhost:5000

   # Terminal 3 - Frontend
   cd frontend
   npm run dev
   # Runs on http://localhost:3000
   ```

4. **Access the application:**
   - Frontend: http://localhost:3000
   - Issuer API: http://localhost:4000
   - Verifier API: http://localhost:5000

### Option 2: Docker Compose (Recommended)

```bash
# Build and run all services
docker-compose up --build

# Run in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

Services will be available at:
- Issuer: http://localhost:4000
- Verifier: http://localhost:5000

*Note: Frontend needs to run separately for now*

### Option 3: Quick Setup Script

```bash
chmod +x local-dev-setup.sh
./local-dev-setup.sh
```

## Running Tests

```bash
# Issuer service tests
cd backend/issuer
npm test

# Verifier service tests
cd backend/verifier
npm test

# Run tests in watch mode
npm run test:watch
```

## API Documentation

### Issuer Service (Port 4000)

**POST /issue**
- Issues a new credential or returns existing if already issued
- Request body: Any JSON object representing a credential
- Response:
  ```json
  {
    "status": "ok",
    "message": "credential issued by worker-1",
    "worker": "worker-1",
    "credentialId": "uuid",
    "issuedAt": "2024-10-06T12:00:00.000Z"
  }
  ```

**GET /healthz**
- Health check endpoint
- Response: `{"status": "ok", "worker": "worker-name"}`

### Verifier Service (Port 5000)

**POST /verify**
- Verifies a credential
- Request body: Credential JSON (must include `credentialId` or `id` field for validation)
- Response:
  ```json
  {
    "status": "ok",
    "valid": true,
    "message": "credential verified by worker-1",
    "worker": "worker-1",
    "verifiedAt": "2024-10-06T12:00:00.000Z",
    "credentialId": "uuid",
    "issuedBy": "issuer-worker",
    "issuedAt": "2024-10-06T11:00:00.000Z"
  }
  ```

**GET /healthz**
- Health check endpoint

## Usage Example

1. **Issue a Credential:**
   - Navigate to http://localhost:3000
   - Enter credential JSON:
     ```json
     {
       "type": "UniversityDegree",
       "holder": "John Doe",
       "degree": "Bachelor of Science",
       "university": "Tech University",
       "year": 2024
     }
     ```
   - Click "Issue Credential"
   - Copy the returned `credentialId`

2. **Verify a Credential:**
   - Navigate to http://localhost:3000/verify
   - Enter the credential with its ID:
     ```json
     {
       "credentialId": "paste-id-here",
       "worker": "issuer-local",
       "issuedAt": "2024-10-06T12:00:00.000Z"
     }
     ```
   - Click "Verify Credential"

## Building for Production

```bash
# Build issuer service
cd backend/issuer
npm run build
npm start

# Build verifier service
cd backend/verifier
npm run build
npm start

# Build frontend
cd frontend
npm run build
npm run preview
```

## Deployment (AWS - Coming Soon)

Kubernetes manifests will be provided in the `k8s/` directory for AWS EKS deployment with:
- Deployment manifests with replica scaling
- Service manifests for internal routing
- Ingress configuration for external access
- ConfigMaps and Secrets for configuration

## Key Design Decisions

1. **Content-Based Deduplication**: Uses SHA-256 hash of canonical JSON to detect duplicate credentials
2. **Worker Identification**: Uses Kubernetes Downward API (POD_NAME env var) to track which worker handled requests
3. **Separate Databases**: Each service has its own SQLite database for data isolation
4. **Stateless Services**: Services can be scaled horizontally without coordination
5. **TypeScript**: Type safety across frontend and backend

## Troubleshooting

**npm permission errors:**
```bash
sudo chown -R $(whoami) ~/.npm
```

**Port already in use:**
```bash
# Find and kill process using port 4000
lsof -ti:4000 | xargs kill -9

# Or change port in package.json scripts
PORT=4001 npm run dev
```

**Docker issues:**
```bash
# Clean up
docker-compose down -v
docker system prune -a

# Rebuild
docker-compose up --build
```

## License

MIT
