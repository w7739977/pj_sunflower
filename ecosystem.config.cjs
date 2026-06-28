module.exports = {
  apps: [{
    name: 'pjsunflower',
    script: 'node_modules/vite/bin/vite.js',
    args: '--port 3008 --host 0.0.0.0',
    cwd: '/home/ubuntu/pj_sunflower',
    watch: false,
    autorestart: true,
    max_restarts: 10,
    env: { NODE_ENV: 'development' }
  }]
};
