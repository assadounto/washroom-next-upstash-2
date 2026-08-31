# Washroom Access — Next.js + Upstash + ESP8266

A QR-based student washroom access demo with two modes:

- **Public scanner** — opens the camera automatically, continuously scans student QR cards, records entry/exit in Upstash, and queues the ESP8266 unlock command.
- **Admin panel** — protected by one locally configured/hardcoded demo username and password. Admin can register students, generate/print QR cards, view students, see who is inside, and view attendance.

There is no Rails backend and no separate SQL database. The Next.js server routes use Upstash Redis.

## Routes

### Public

- `/` → redirects to `/scan`
- `/scan` → continuous public camera scanner

The scanner works as a kiosk:

1. Camera starts automatically.
2. Student points their QR card at the camera.
3. The QR is validated.
4. Entry or exit is recorded.
5. An unlock command is queued for the ESP8266.
6. The result is displayed for a short cooldown.
7. The camera automatically becomes ready for the next student.

The cooldown defaults to 4 seconds and can be changed with `NEXT_PUBLIC_SCAN_COOLDOWN_SECONDS`.

### Admin

- `/admin/login`
- `/admin`
- `/admin/register`
- `/admin/students`
- `/admin/students/[id]`
- `/admin/inside`
- `/admin/attendance`

Admin pages and management APIs are protected by an HTTP-only signed session cookie.

## Admin credentials

Configure the local demo administrator in `.env.local`:

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=washroom2026
ADMIN_SESSION_SECRET=replace-this-with-a-long-random-secret
```

These values are server-only; do not prefix them with `NEXT_PUBLIC_`.

For a school demo, one hardcoded/local administrator is enough. Change the password and session secret before deploying.

## Install

```bash
npm install
cp .env.example .env.local
```

Create an Upstash Redis database and set:

```env
UPSTASH_REDIS_REST_URL=https://YOUR-DATABASE.upstash.io
UPSTASH_REDIS_REST_TOKEN=YOUR_UPSTASH_REST_TOKEN
```

Complete example:

```env
UPSTASH_REDIS_REST_URL=https://YOUR-DATABASE.upstash.io
UPSTASH_REDIS_REST_TOKEN=YOUR_UPSTASH_REST_TOKEN

DEVICE_API_KEY=washroom-device-secret-2026

ADMIN_USERNAME=admin
ADMIN_PASSWORD=washroom2026
ADMIN_SESSION_SECRET=change-this-to-a-long-random-value

NEXT_PUBLIC_DOOR_DEVICE_ID=washroom-1
NEXT_PUBLIC_SCHOOL_NAME=Student Washroom Access
NEXT_PUBLIC_SCAN_COOLDOWN_SECONDS=4
```

Run:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

The site immediately redirects to the public scanner.

Admin:

```text
http://localhost:3000/admin
```

## QR and attendance flow

Admin registers a student. The student receives a QR such as:

```text
WASHROOM:<random-token>
```

First valid scan:

```text
Student outside
      ↓
Scan QR
      ↓
ENTRY
      ↓
Record open visit
      ↓
Queue unlock
```

Second valid scan:

```text
Student already inside
      ↓
Scan same QR
      ↓
EXIT
      ↓
Complete visit
      ↓
Queue unlock
```

The public page also pauses after each read so the camera cannot immediately process another QR during the result screen. The API has an additional short per-student scan cooldown to protect against duplicate reads.

## Redis data

Upstash holds shared web-app state:

- students
- QR token indexes
- visits/attendance
- currently-inside indexes
- per-device temporary door command queues

The ESP8266 never receives student information. It only receives an `unlock` command.

## ESP8266

Firmware is in:

```text
esp8266/washroom_door.ino
```

Set:

```cpp
const char* WIFI_SSID = "YOUR_WIFI";
const char* WIFI_PASSWORD = "YOUR_PASSWORD";
const char* SERVER_BASE_URL = "https://YOUR-DEPLOYMENT.vercel.app";
const char* DEVICE_ID = "washroom-1";
const char* DEVICE_API_KEY = "washroom-device-secret-2026";
```

The ESP polls:

```text
GET /api/device/command?device_id=washroom-1
X-Device-Key: washroom-device-secret-2026
```

After a valid scan it receives an unlock command, activates the relay for roughly 3 seconds, then turns the relay off again.

Typical relay wiring for the demo:

```text
NodeMCU        Relay module
D1/GPIO5  ->   IN
GND       ->   GND
VIN/5V    ->   VCC
```

Use a correctly rated external supply for an actual electric lock. Do not power the lock from the ESP8266.

## Production notes

- Camera access on a deployed website requires HTTPS. Vercel provides HTTPS automatically.
- The hardcoded admin setup is appropriate for this demo, not a multi-admin production identity system.
- Change `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and `DEVICE_API_KEY` before public deployment.
