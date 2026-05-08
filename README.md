# study instrumentals

Finds instrumental versions of songs using YouTube Music so you can study without distracting lyrics.

## Setup

1. Create a virtual environment:

   ```
   python3 -m venv venv
   source venv/bin/activate
   ```

2. Install dependencies:

   ```
   pip install -r requirements.txt
   ```

3. Run the backend from the `backend` folder:

   ```
   cd backend
   uvicorn main:app --reload
   ```

4. In a separate terminal, serve the frontend from the `frontend` folder:

   ```
   cd frontend
   python3 -m http.server 3000
   ```

5. Open [localhost:3000](http://localhost:3000) in your browser.
