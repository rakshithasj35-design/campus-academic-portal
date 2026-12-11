"""Start live Flask & Vite preview servers, verify real HTTP + SPA routing, and shut down."""

import os
import subprocess
import sys
import time
import requests

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(PROJECT_DIR, "backend")
FRONTEND_DIR = os.path.join(PROJECT_DIR, "frontend")


def main():
    flask_proc = subprocess.Popen(
        [sys.executable, os.path.join(BACKEND_DIR, "app.py")],
        cwd=BACKEND_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    vite_proc = subprocess.Popen(
        ["npm.cmd", "run", "preview", "--", "--port", "4173", "--host", "127.0.0.1"],
        cwd=FRONTEND_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    try:
        # Wait for servers
        for _ in range(20):
            try:
                r = requests.get("http://127.0.0.1:5000/api/health", timeout=1)
                r2 = requests.get("http://127.0.0.1:4173/", timeout=1)
                if r.status_code == 200 and r2.status_code == 200:
                    break
            except Exception:
                time.sleep(0.5)

        health = requests.get("http://127.0.0.1:5000/api/health", timeout=3)
        assert health.status_code == 200, f"Health failed: {health.status_code}"
        print("LIVE FLASK HEALTH:", health.json())

        # Test CORS & Session Login over real HTTP
        sess = requests.Session()
        login_res = sess.post(
            "http://127.0.0.1:5000/api/auth/login",
            json={"username": "admin@college.edu", "password": "Admin@123"},
            headers={"Origin": "http://localhost:5173"},
            timeout=3,
        )
        assert login_res.status_code == 200
        assert login_res.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"
        print("LIVE LOGIN & CORS OK:", login_res.json()["user"]["Role"])

        dash = sess.get("http://127.0.0.1:5000/api/admin/dashboard", timeout=3)
        assert dash.status_code == 200
        print("LIVE ADMIN DASHBOARD STATS:", dash.json()["stats"])

        # Test direct browser refresh on deep React Router URLs served by Vite preview
        for route in ["/", "/about", "/contact", "/register", "/login", "/admin/students", "/faculty/attendance/mark", "/student/reports"]:
            page = requests.get(f"http://127.0.0.1:4173{route}", timeout=3)
            assert page.status_code == 200 and "<div id=\"root\"></div>" in page.text

        # Verify local campus background image is served cleanly
        bg_img = requests.get("http://127.0.0.1:4173/campus-bg.jpg", timeout=3)
        assert bg_img.status_code == 200 and len(bg_img.content) > 100000
        print("LIVE SPA DEEP-ROUTE & CAMPUS IMAGE CHECK: ALL PASSED")

    finally:
        flask_proc.terminate()
        vite_proc.terminate()
        try:
            flask_proc.wait(timeout=5)
        except Exception:
            flask_proc.kill()
        try:
            vite_proc.wait(timeout=5)
        except Exception:
            vite_proc.kill()


if __name__ == "__main__":
    main()
