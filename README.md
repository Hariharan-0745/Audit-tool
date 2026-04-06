# MERN Stack Audit Management System

This is the fully converted MERN stack version of the Audit Management System.

## Architecture Upgrades: SQLite to MongoDB

1. **Database Driver**: The project now uses Mongoose (ODM) instead of `sqlite3`. 
2. **Data Modeling**: 
   - Instead of SQL tables with pre-defined strict columns, we now use Mongoose Schemas (`User`, `Vendor`, `AuditRequest`) which internally map to MongoDB Collections.
   - Dynamic data like `purchase_data` is now seamlessly stored as an embedded JSON object (`mongoose.Schema.Types.Mixed`) rather than being stringified into a TEXT column.
3. **Relationships**: 
   - Instead of complex SQL `JOIN` queries, references are managed through Mongoose's `ObjectId` relations. 
   - For instance, when querying an `AuditRequest`, we simply use `.populate('assigned_to', 'username')` to pull in Auditor details organically.
4. **Queries**: 
   - `db.run()` and `db.all()` raw SQL have been entirely replaced by Mongoose methods like `Model.find()`, `Model.create()`, and `Model.findByIdAndUpdate()`.
   - Aggregations (like grouping spend by vendor) now utilize MongoDB's powerful Aggregation pipeline instead of SQL `GROUP BY`.

## Data Flow in MERN

1. **React (Frontend)**: The UI is rendered using React components. The frontend stores authentication tokens securely in `localStorage` and embeds them into the headers of HTTP requests using Axios interceptors.
2. **Express (Backend)**: Axios HTTP requests (e.g. POST to `/api/audits`) are caught by Express routes. 
3. **Middleware**: A centralized `authMiddleware` intercepts the request, verifies the JSON Web Token (JWT), and populates `req.user`.
4. **Controllers & Mongoose**: The request gets routed to a specific controller function. The controller invokes Mongoose model methods (e.g., `AuditRequest.create()`). 
5. **MongoDB**: Mongoose executes the internal MongoDB command, saves the BSON Document, and passes the result back to the controller.
6. **Response loop**: The Express controller responds with JSON data. Axios resolves the Promise, the React state updates via Hooks (like `useState`), and the UI automatically re-renders to reflect the new state.

## How to Run

### Prerequisites
- Node.js installed
- MongoDB installed and running locally on standard port (27017)

### 1. Server Setup
1. Open a terminal and navigate to the backend directory:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the backend:
   ```bash
   npm run dev
   # OR
   node index.js
   ```
   *(Server starts on http://localhost:5000)*

### 2. Client Setup
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite React app:
   ```bash
   npm run dev
   ```
   *(Frontend usually starts on http://localhost:5173)*

### Testing the app
1. Open the React app in your browser.
2. Register an "Auditor" account and a "User" account.
3. Log in as the User to start creating records.

## Strict Vendor Supply Validation (Phase 2)

**Data flow from user → vendor → auditor:**
1. **User Phase**: When a user creates a request, the form auto-fills from their previous sessions. They submit an Audit Request for an `item` with a specific `amount` to a `vendor`.
2. **Vendor Phase**: The backend receives the request. Structurally, it saves the `AuditRequest`, but it *also* appends a record of this transaction to the `Vendor` document's `supplyList` array. This simulates the vendor recording the supply.
3. **Auditor Phase**: The auditor visits the "Verify Panel". The backend delivers the pending audits. Behind the scenes, the backend cross-references the `AuditRequest` details with the `Vendor.supplyList`. The frontend visually indicates if the cross-reference is fully verified (Match vs Mismatch).

**How Validation Works Internally:**
When an Auditor clicks "Approve Request", the backend intercepts the request (`PUT /api/audits/:id/approve`). 
Instead of blindly updating the DB, it queries the `Vendor` collection and iterates over the `supplyList` looking for the exact permutation of `{ userId, item, amount }`. 
- **IF MATCHED**: The audit is marked `'VERIFIED'`. 
- **IF MISMATCHED**: The backend refuses to update the DB, automatically updating the status to `'REJECTED'`, saving the note "Vendor supply mismatch", and returning a 400 error to the client.

**Sample API Response (`GET /api/audits`)**
```json
[
  {
    "_id": "60d5ec...",
    "title": "Hardware Purchase",
    "item": "Laptops",
    "amount": 50000,
    "status": "PENDING_REVIEW",
    "vendor_name": "Tech Corp",
    "isMatch": true,
    "matchedSupply": {
       "userId": "60d5eb...",
       "amount": 50000,
       "item": "Laptops",
       "date": "2023-10-01T12:00:00Z"
    }
  }
]
```
