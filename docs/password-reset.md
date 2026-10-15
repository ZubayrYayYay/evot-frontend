# Passwords and recovery

Login and registration now share responsive, theme-aware inputs/cards with visible labels, autofill hints, password visibility controls and inline feedback. The surrounding auth layout respects Light/Dark mode instead of forcing a conflicting background. Existing passwords can still sign in.

New passwords must have at least **8 characters**, **one uppercase A-Z letter**, and **one special character**. Whitespace does not count as the special character. The maximum is 255 characters. The frontend and backend apply this policy to registration, initial administrator setup/CLI, administrator-created users, profile password changes and password reset. A matching confirmation is required. Lowercase letters and digits are not additional mandatory rules.

## Configure email

Set backend `MAIL_MAILER=smtp` and the provider's MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD and MAIL_FROM_ADDRESS. Set `FRONTEND_URL` to the website origin, for example `https://evot.example.org`, then run `php artisan config:clear`.

`FRONTEND_URL` must lead to the frontend, not port 8000's API. For Wi-Fi testing, run the frontend on a phone-reachable host and use that address, for example `http://192.168.1.7:4200`. Configure the existing Laravel stateful/cookie settings for that host as explained in local-development.md. A phone cannot open the computer's localhost. Production hosting must serve the Angular index for `/reset-password` and proxy `/api` and `/sanctum` correctly.

Reset emails use the configured Laravel mailer synchronously. They do not require the application-alert queue, Firebase or APPLICATION_EMAIL_ENABLED=true. With the default log mailer, messages are written to the local Laravel log instead of delivered; logs can contain reset links and must remain private. Real SMTP credentials and delivery testing are still deferred as requested.

## Reset flow

Select **Forgot password?**, enter the account email, and open the link from the message. Supply and confirm a new password. The reset page also explains missing, expired or invalid links and lets you request another. Android uses this same flow; email links open the website in the phone browser, and you can return to the app to sign in afterward.

The request response is generic for existing and unknown emails. Requests have IP rate limits and a per-account cooldown. Tokens are hashed in the database, expire after 60 minutes, and are consumed once. Resetting the password revokes native access tokens, registered push devices and sessions using the configured database session driver. It does not activate a pending/inactive account or change roles. Sign in again after success. If you switch away from database sessions, implement equivalent session revocation for that driver before relying on it.

Browser reset requests initialize CSRF protection; native requests use the configured backend origin. Only the frontend origin is sent as referrer information (paths and query tokens are omitted) and reset tokens are removed from the address bar after successful reset. Tests use fake mail and isolated databases, so no real reset email was sent during implementation.
