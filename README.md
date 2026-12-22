CaterPro – Catering Service Management Platform
CaterPro is a centralized platform for discovering catering packages, managing event bookings, and processing payments after catering services are completed. It connects customers, catering managers, and administrators through role-based dashboards.
Live project
- Live site: https://caterpro-zeta.vercel.app
- Client repository: https://github.com/suave-sajid/caterPro-client
- Server repository: https://github.com/suave-sajid/caterPro-api
Key features
- Browse catering packages with search, category and price filters, sorting, and pagination.
- View package details, included menu items, fixed per-person pricing, and business information.
- Submit booking requests with event details, guest count, and special requirements.
- Manage bookings, track event progress, and pay after service completion.
- Role-based dashboards for customers, catering managers, and administrators.
- Better Auth authentication with Google sign-in and JWT-based API authorization.
- Stripe Checkout payments with backend verification and transaction history.
- CaterPro Assistant for AI-powered package recommendations based on platform data.
- Dashboard analytics, notifications, and responsive layouts.
Booking and payment workflow
1. A customer selects a package and submits an event booking request.
2. The backend calculates the total using the package price and guest count.
3. The catering manager accepts or rejects the request.
4. An accepted booking progresses through Confirmed, Preparation, In Progress, and Completed.
5. After completion, the customer can pay the full amount through Stripe.
6. The backend verifies the payment before marking it Paid.
7. The customer can review the completed catering service.
No advance, partial payment, or price negotiation is required. Managers cannot manually mark payments as paid.
Roles
- Customer: Explore packages, submit and track bookings, pay for completed events, and manage profile information.
- Catering Manager: Manage business profile, packages and their menus, booking requests, event progress, and payment records.
- Admin: Manage users, managers, categories, packages, bookings, and platform-wide transactions.
Technology stack
- Frontend: Next.js, React, Tailwind CSS, Better Auth
- Backend: Node.js, Express.js, MongoDB, Mongoose
- Payments: Stripe Checkout and webhooks
- AI: Gemini API or another configured AI provider
- Authentication: Better Auth, MongoDB adapter, JWT
npm packages
Key packages used or planned include next, react, tailwindcss, better-auth, express, mongoose, dotenv, cors, and stripe. Check each repository's package.json for the exact installed dependencies.
Local setup
1. Clone the client and server repositories.
2. Install Node.js 20.19 or newer and a MongoDB database connection.
3. Run npm install in each repository.
4. Configure the environment variables required by each repository using its .env.example file. Keep credentials out of version control.
5. Start the backend and frontend with the scripts defined in their respective package.json files (typically npm run dev).
6. Configure Stripe Checkout redirect URLs and the webhook endpoint for your environment. Use Stripe test mode for local payment testing.
Environment configuration
Configure MongoDB, Better Auth, Google OAuth, Stripe, AI provider, and application URLs as required by the relevant repository. Keep secret keys and database credentials on the server. Never commit real .env files or secrets.
Deployment
Deploy the frontend and backend separately. Configure production environment variables, allowed frontend origins, authentication callback URLs, Stripe redirect URLs, and the Stripe webhook signing secret. Verify that private routes survive refresh and that payment verification works in production.