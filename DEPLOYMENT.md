# Deployment Guide

## Production Checklist

### Before Deployment

- [ ] Change `JWT_SECRET` in production
- [ ] Set `NODE_ENV=production`
- [ ] Update `CORS_ORIGIN` to production frontend URL
- [ ] Use strong database password
- [ ] Enable HTTPS
- [ ] Set up database backups
- [ ] Configure rate limiting
- [ ] Set up logging
- [ ] Review and update all default passwords

### Environment Variables for Production
```env
NODE_ENV=production
PORT=5000
DB_HOST=your-db-host
DB_USER=your-db-user
DB_PASSWORD=strong-password-here
DB_NAME=hsportal
JWT_SECRET=very-long-random-secret-key
CORS_ORIGIN=https://your-frontend-domain.com
```

### Database Security

1. Create a dedicated database user
2. Grant only necessary permissions
3. Use SSL for database connections
4. Regular backups

### Recommended Hosting Platforms

- **Heroku**: Easy deployment with PostgreSQL
- **AWS EC2**: Full control
- **DigitalOcean**: Simple and affordable
- **Railway**: Modern deployment platform

### Using PM2 (Process Manager)
```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start server.js --name hsportal-api

# Save process list
pm2 save

# Setup auto-restart on server reboot
pm2 startup
```

### Nginx Reverse Proxy
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### SSL Certificate (Let's Encrypt)
```bash
sudo certbot --nginx -d api.yourdomain.com
```

---

## Monitoring

- Set up error logging (Winston, Sentry)
- Monitor API performance
- Track database queries
- Set up alerts for downtime