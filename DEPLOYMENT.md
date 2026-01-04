# Deployment Guide - Fly.io

Deploy the Multisig Coordinator to Fly.io with custom domain multisig.nauths.io

## Prerequisites

- Fly.io account (sign up at https://fly.io)
- Fly CLI installed (`brew install flyctl` or https://fly.io/docs/hands-on/install-flyctl/)
- Domain nauths.io DNS access

## Step 1: Install Fly CLI

```bash
# macOS
brew install flyctl

# Or use install script
curl -L https://fly.io/install.sh | sh

# Login to Fly.io
flyctl auth login
```

## Step 2: Create Fly App

```bash
# Navigate to project directory
cd /Users/tim/multisig-coordinator

# Launch the app (follow prompts)
flyctl launch

# When prompted:
# - App name: multisig-coordinator
# - Region: Choose closest (e.g., iad for US East)
# - PostgreSQL: No (we're using SQLite)
# - Redis: No
# - Deploy now: No (we'll do it manually)
```

## Step 3: Create Volume for SQLite

```bash
# Create persistent volume for database
flyctl volumes create sqlite_data --size 1 --region iad

# Verify volume created
flyctl volumes list
```

## Step 4: Set Secrets (Optional)

```bash
# If you want to use a different RPC URL
flyctl secrets set SEPOLIA_RPC_URL=https://your-rpc-url.com
```

## Step 5: Deploy

```bash
# Deploy the application
flyctl deploy

# This will:
# 1. Build Docker image
# 2. Build React frontend
# 3. Copy frontend to Rails public/
# 4. Run database migrations
# 5. Deploy to Fly.io
```

## Step 6: Configure Custom Domain

### A. Add Certificate

```bash
# Add SSL certificate for nauths.io
flyctl certs create multisig.nauths.io

# Check certificate status
flyctl certs show multisig.nauths.io
```

### B. Configure DNS

Add these DNS records in your nauths.io DNS provider:

```
Type: CNAME
Name: multisig
Value: multisig-coordinator.fly.dev
TTL: 300 (or auto)
```

**OR** if CNAME at root is not supported:

```
Type: A
Name: multisig
Value: [IP from flyctl ips list]
TTL: 300

Type: AAAA
Name: multisig
Value: [IPv6 from flyctl ips list]
TTL: 300
```

### C. Verify DNS

```bash
# Get Fly.io IPs
flyctl ips list

# Check DNS propagation
dig multisig.nauths.io

# Verify certificate
flyctl certs check multisig.nauths.io
```

## Step 7: Verify Deployment

```bash
# Check app status
flyctl status

# View logs
flyctl logs

# Open in browser
flyctl open

# Or visit directly
open https://multisig.nauths.io
```

## Monitoring & Maintenance

### View Logs

```bash
# Live logs
flyctl logs

# Filter Rails logs
flyctl logs --app multisig-coordinator
```

### Scale Resources

```bash
# Scale memory
flyctl scale memory 1024

# Scale CPUs
flyctl scale count 2
```

### Database Backup

```bash
# SSH into app
flyctl ssh console

# Inside container, backup database
cd /app/db
sqlite3 production.sqlite3 .dump > backup.sql
exit

# Download backup (from local machine)
flyctl ssh sftp get /app/db/backup.sql ./backup.sql
```

### Update Environment Variables

```bash
# Set new environment variable
flyctl secrets set VARIABLE_NAME=value

# List current secrets
flyctl secrets list
```

### Redeploy

```bash
# After making code changes
git add .
git commit -m "Update"
flyctl deploy
```

## Troubleshooting

### App Won't Start

```bash
# Check logs
flyctl logs

# Common issues:
# 1. Database migration failed
# 2. Volume not mounted
# 3. Build failed

# SSH into app to debug
flyctl ssh console
```

### Domain Not Working

```bash
# Verify certificate
flyctl certs check multisig.nauths.io

# Check DNS
dig multisig.nauths.io

# Ensure CNAME points to: multisig-coordinator.fly.dev
```

### Database Issues

```bash
# SSH into app
flyctl ssh console

# Check database
cd /app/db
ls -la
sqlite3 production.sqlite3

# Inside SQLite:
.tables
.quit
```

### Build Fails

```bash
# Check Dockerfile syntax
# Check that client/package.json exists
# Ensure dependencies install correctly

# Build locally to test
docker build -t test .
docker run -p 3000:3000 test
```

## Production Checklist

- [x] Dockerfile created
- [x] fly.toml configured
- [x] Volume created for SQLite
- [ ] DNS CNAME configured
- [ ] SSL certificate issued
- [ ] App deployed
- [ ] Domain resolves correctly
- [ ] Test Safe registration
- [ ] Test proposal creation
- [ ] Test signing flow
- [ ] Test execution

## Cost Estimate

- **App**: ~$5/month (shared-cpu-1x, 512MB RAM, auto-suspend enabled)
- **Volume**: ~$0.15/month (1GB SSD)
- **Total**: ~$5.15/month

With auto-suspend, the app will sleep when idle and wake on requests, keeping costs minimal.

## Post-Deployment

Once deployed, test the full flow:

1. Visit https://multisig.nauths.io
2. Connect MetaMask
3. Register a Sepolia Safe
4. Create a proposal
5. Sign with multiple owners
6. Execute the transaction

## Support

- Fly.io Docs: https://fly.io/docs
- Fly.io Community: https://community.fly.io
- Status: https://status.fly.io

---

**Ready to deploy? Run:**

```bash
flyctl launch
flyctl volumes create sqlite_data --size 1
flyctl deploy
flyctl certs create multisig.nauths.io
```

Then configure DNS and you're live! 🚀
