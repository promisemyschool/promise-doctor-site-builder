# Previewing doctor websites locally

## Platform app

- http://localhost:3000 — marketing + portals

## Subdomain-style public sites

1. Publish a website in the doctor dashboard (assigns a subdomain slug).
2. Open: `http://{subdomain}.doctorsite.localhost:3000`

Most modern browsers resolve `*.localhost` to `127.0.0.1`.

If needed, add to `/etc/hosts`:

```
127.0.0.1 doctorsite.localhost
127.0.0.1 demo.doctorsite.localhost
```

## Template demos (no publish required)

- `/site-demo/cardiology-01`
- `/site-demo/dermatology-02`
- …all 36 template slugs (`{specialty}-01` through `{specialty}-06`)

## Authenticated draft preview

- `/preview/{websiteId}` while logged in as the website owner
