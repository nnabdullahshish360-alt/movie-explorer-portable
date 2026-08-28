# Movie Explorer — Local + Worldwide Test Access

Movie Explorer is a Node.js / Express / EJS demo application for movie discovery, streaming demos, ratings/comments, favorites, subscriptions, cinema tickets, downloads for licensed titles, password reset OTP hooks, and a separate admin panel.

## Important: localhost vs worldwide access

`http://localhost:3000` is only reachable from the same computer running Movie Explorer. This is how localhost works on every operating system.

This package adds **Public Mode**. The application still runs on your PC at `http://localhost:3000`, while Cloudflare Quick Tunnel creates a temporary public HTTPS address such as:

`https://random-words.trycloudflare.com`

Share that HTTPS address — not `localhost` — with people outside your network.

Public Mode is intended for development/testing. The public URL exists only while your computer, Movie Explorer, and the tunnel window are running. A new public URL may be created each time.

## Windows — easiest setup

### Local-only
1. Install Node.js 18+.
2. Extract this ZIP.
3. Double-click `START_WINDOWS.bat`.
4. Open `http://localhost:3000`.

### Worldwide test access
1. Make sure the PC has Internet access.
2. Double-click `START_PUBLIC_WINDOWS.bat`.
3. On first run it automatically:
   - creates a secure local `.env`,
   - installs npm packages if needed,
   - downloads the official Cloudflare `cloudflared` client,
   - starts Movie Explorer,
   - opens a temporary public HTTPS tunnel.
4. Wait for the terminal to print **PUBLIC MOVIE EXPLORER LINK**.
5. Share the `https://....trycloudflare.com` link.
6. Keep that terminal window open.
7. Press Ctrl+C when you want to stop Internet access.

You do **not** need to open port 3000 in your router for Cloudflare Public Mode.

## Admin login

On the first run, this package generates a random strong admin password instead of exposing a universal default password.

- Admin email: `admin@gmail.com`
- Admin password: printed in the first-run terminal and stored locally in `.env`
- Admin page: `/admin/login`

Do not share `.env` or your admin password.

If you already have a database created with different admin credentials, use `RESET_ADMIN_WINDOWS.bat` after updating the desired credentials in `.env`.

## Gmail OTP

Real email OTP delivery requires Gmail SMTP credentials in `.env`:

- `SMTP_USER=your-gmail@gmail.com`
- `SMTP_PASS=your-google-app-password`

Without SMTP configuration, the development OTP is shown in the server console instead of being delivered by Gmail.

## Same-Wi-Fi LAN access

Normal local mode also prints LAN addresses such as `http://192.168.1.20:3000`. These are only for devices on the same network.

If LAN access is blocked on Windows, run `ALLOW_PORT_3000_WINDOWS.bat` as Administrator. This firewall step is not required for Cloudflare Public Mode.

## macOS / Linux

Local mode:

```sh
chmod +x START_MAC_LINUX.sh
./START_MAC_LINUX.sh
```

Public mode requires `cloudflared` installed first, then:

```sh
chmod +x START_PUBLIC_MAC_LINUX.sh
./START_PUBLIC_MAC_LINUX.sh
```

## Production warning

Cloudflare Quick Tunnels are for testing/development, not a permanent production deployment. For a real always-online website with a stable domain, deploy the Node application and persistent database/uploads to a hosting provider and configure a permanent domain/TLS setup.

Also use only movie/video files for which you have the legal distribution or streaming rights.
