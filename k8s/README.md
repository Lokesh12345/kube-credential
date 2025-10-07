# Kubernetes Deployment Guide

## Prerequisites

1. AWS Account with EKS cluster
2. kubectl configured to access your cluster
3. AWS Load Balancer Controller installed in your cluster
4. Docker images pushed to ECR

## Deployment Steps

### 1. Build and Push Docker Images

```bash
# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com

# Build and tag issuer
cd backend/issuer
docker build -t kube-credential-issuer .
docker tag kube-credential-issuer:latest <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/kube-credential-issuer:latest
docker push <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/kube-credential-issuer:latest

# Build and tag verifier
cd ../verifier
docker build -t kube-credential-verifier .
docker tag kube-credential-verifier:latest <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/kube-credential-verifier:latest
docker push <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/kube-credential-verifier:latest
```

### 2. Update Image References

Edit the deployment files and replace `<YOUR_ECR_REGISTRY>` with your actual ECR registry URL:
- `issuer-deployment.yaml`
- `verifier-deployment.yaml`

Example:
```yaml
image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/kube-credential-issuer:latest
```

### 3. Deploy to Kubernetes

```bash
# Create namespace
kubectl apply -f namespace.yaml

# Deploy issuer service
kubectl apply -f issuer-deployment.yaml -n kube-credential

# Deploy verifier service
kubectl apply -f verifier-deployment.yaml -n kube-credential

# Create ingress
kubectl apply -f ingress.yaml -n kube-credential
```

### 4. Verify Deployment

```bash
# Check pods
kubectl get pods -n kube-credential

# Check services
kubectl get svc -n kube-credential

# Check ingress
kubectl get ingress -n kube-credential

# View logs
kubectl logs -f deployment/kube-credential-issuer -n kube-credential
kubectl logs -f deployment/kube-credential-verifier -n kube-credential
```

### 5. Test the APIs

```bash
# Get the ingress URL
INGRESS_URL=$(kubectl get ingress kube-credential-ingress -n kube-credential -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')

# Test issuer
curl -X POST http://$INGRESS_URL/issue \
  -H "Content-Type: application/json" \
  -d '{"type":"test","data":"sample"}'

# Test verifier
curl -X POST http://$INGRESS_URL/verify \
  -H "Content-Type: application/json" \
  -d '{"credentialId":"YOUR_ID","worker":"worker-1","issuedAt":"2024-01-01T00:00:00Z"}'
```

## Scaling

```bash
# Scale issuer to 5 replicas
kubectl scale deployment kube-credential-issuer --replicas=5 -n kube-credential

# Scale verifier to 5 replicas
kubectl scale deployment kube-credential-verifier --replicas=5 -n kube-credential

# Auto-scaling (optional)
kubectl autoscale deployment kube-credential-issuer --cpu-percent=70 --min=3 --max=10 -n kube-credential
kubectl autoscale deployment kube-credential-verifier --cpu-percent=70 --min=3 --max=10 -n kube-credential
```

## Monitoring

```bash
# Watch pod status
kubectl get pods -n kube-credential -w

# Describe a pod
kubectl describe pod <pod-name> -n kube-credential

# View events
kubectl get events -n kube-credential --sort-by='.lastTimestamp'
```

## Troubleshooting

### Pods not starting
```bash
kubectl describe pod <pod-name> -n kube-credential
kubectl logs <pod-name> -n kube-credential
```

### Ingress not working
```bash
kubectl describe ingress kube-credential-ingress -n kube-credential
```

### Check AWS Load Balancer Controller
```bash
kubectl logs -n kube-system deployment/aws-load-balancer-controller
```

## Clean Up

```bash
# Delete all resources
kubectl delete -f ingress.yaml -n kube-credential
kubectl delete -f verifier-deployment.yaml -n kube-credential
kubectl delete -f issuer-deployment.yaml -n kube-credential
kubectl delete -f namespace.yaml
```

## Architecture

The deployment consists of:

- **3 replicas** of Issuer service (scalable)
- **3 replicas** of Verifier service (scalable)
- **ClusterIP Services** for internal communication
- **Application Load Balancer** via Ingress for external access
- **Health checks** on /healthz endpoint
- **Resource limits** to prevent overconsumption
- **Pod name injection** via Downward API for worker tracking

Each pod will have a unique name like:
- `kube-credential-issuer-7d8f9b5c6d-abc12`
- `kube-credential-verifier-6c5d4e3f2a-xyz89`

These names are injected as the POD_NAME environment variable and returned in API responses.
