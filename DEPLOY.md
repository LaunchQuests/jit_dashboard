# Deploying Just In Time Training Hub on Hostinger

The app is a Node.js server that stores its data on disk, so it needs a **Hostinger VPS** (KVM 1 or higher). Shared web hosting can't run it with its own IP address.

When you're done you'll have:

| | Plain IP (works immediately) | HTTPS (needed to install the app on phones) |
|---|---|---|
| Store App | `http://YOUR_IP/` | `https://YOUR-IP-WITH-DASHES.sslip.io/` |
| Management | `http://YOUR_IP/management` | `https://…sslip.io/management` |
| Admin | `http://YOUR_IP/admin` | `https://…sslip.io/admin` |

Example: for IP `82.112.3.45`, the HTTPS address is `https://82-112-3-45.sslip.io`. [sslip.io](https://sslip.io) is a free service that turns an IP address into a hostname, so the server can get a free HTTPS certificate without a domain.

---

## 1. Create the VPS (one time)

1. Go to **hPanel → VPS → Set up**.
2. For the operating system, choose **Ubuntu 24.04** (plain OS, no control panel).
3. Choose a **data center close to your stores** (for example India / Mumbai if available).
4. Set a **root password**. Optionally add your SSH key.
5. When the VPS is ready, copy its **IP address** from the VPS overview page.
6. If the VPS has a firewall enabled in hPanel (**VPS → Security → Firewall**), allow ports **22, 80 and 443**.

## 2. Put the app on the server

### Option A – one command from this Mac (recommended)

Run this in Terminal, in the project folder:

```bash
./deploy/deploy.sh root@YOUR_IP
```

Enter the root password when asked. The script uploads the app, then installs Node.js, the web server (Caddy) and the firewall, starts the app and prints the links.

To publish changes later, run the same command again. Your data (stores, reports, videos) stays on the server and is never overwritten.

### Option B – without Terminal (Hostinger browser terminal)

1. On your computer, run `./deploy/make-zip.sh`. This creates `training-hub.zip`.
2. Upload `training-hub.zip` to the server's `/root` folder with an SFTP app such as FileZilla (host: your IP, user: `root`, port: `22`).
3. In **hPanel → VPS → Browser terminal**, run:

```bash
apt-get update && apt-get install -y unzip
mkdir -p /opt/training-hub && unzip -o /root/training-hub.zip -d /opt/training-hub
bash /opt/training-hub/deploy/setup-server.sh
```

## 3. First login

The setup creates **new random passwords**, prints them at the end, and saves them on the server:

```bash
cat /root/training-hub-credentials.txt
```

1. Log in to **Admin** (`/admin`).
2. Under **Stores**, set each store's own password and PIN.
3. Under **Management Access**, create the real management users.
4. Delete or edit the sample stores, models and reports.

## 4. Install the app on phones and tablets

Use the **https://…sslip.io** link. Phones only install apps from HTTPS links.

- **Android (Chrome):** open the link. An **Install** banner appears; you can also use the ⋮ menu → *Install app*.
- **iPhone / iPad (Safari):** open the link, tap **Share**, then **Add to Home Screen**.
- **Laptop (Chrome / Edge):** use the install icon in the address bar.

The installed app opens full-screen with its own icon. Management and Admin can be installed the same way from `/management` and `/admin`.

## 5. Day-to-day

| Task | Command (on the server) |
|---|---|
| App status | `systemctl status training-hub` |
| Live logs | `journalctl -u training-hub -f` |
| Restart | `systemctl restart training-hub` |
| Backup data | `tar czf /root/hub-backup-$(date +%F).tgz /var/lib/training-hub` |

Everything the app stores (database and uploaded files) is in **`/var/lib/training-hub`**. Back it up regularly. Hostinger's VPS **Snapshots** also work for this.

## 6. Moving to your own domain later

1. Point an **A record** for, say, `training.yourbrand.com` to the VPS IP.
2. Redeploy with the domain:

```bash
DOMAIN=training.yourbrand.com ./deploy/deploy.sh root@YOUR_IP
```

HTTPS for the domain is set up automatically. The IP and sslip.io links keep working.
