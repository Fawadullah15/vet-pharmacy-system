"""
=============================================================
  Pharmacy Manager  —  LICENSE KEY GENERATOR
  *** PRIVATE TOOL — DO NOT SHARE WITH CLIENTS ***
=============================================================

How to use:
  1. Ask the client to open their Pharmacy Manager app.
  2. The app will show an "Activation Required" screen with their Machine ID.
  3. The client shares their Machine ID with you (e.g. "A1B2-C3D4-E5F6-G7H8").
  4. Run this script and paste their Machine ID when prompted.
  5. Copy the generated License Key and send it back to the client.
  6. The client enters it into the app and it unlocks permanently.

IMPORTANT:
  - Each Machine ID produces a UNIQUE key. One key only works on one PC.
  - If the client changes their motherboard, they need a new key.
  - Never give out this script or the SECRET_SALT below.
=============================================================
"""

import hashlib
import hmac
import sys


# ─── SECRET SALT ────────────────────────────────────────────────────────────
# This MUST match exactly what is in backend/main.py → _LICENSE_SALT
SECRET_SALT = "PM-SECRET-SALT-2026-XK9"
# ────────────────────────────────────────────────────────────────────────────


def generate_key(machine_id: str) -> str:
    """Generate the license key for the given Machine ID."""
    clean_id = machine_id.strip().upper().replace("-", "").replace(" ", "")
    raw = hmac.new(
        SECRET_SALT.encode(),
        clean_id.encode(),
        hashlib.sha256,
    ).hexdigest().upper()[:16]
    return f"{raw[:4]}-{raw[4:8]}-{raw[8:12]}-{raw[12:16]}"


def main():
    print("=" * 60)
    print("  PHARMACY MANAGER — LICENSE KEY GENERATOR (PRIVATE)")
    print("=" * 60)
    print()

    if len(sys.argv) > 1:
        # Also accept Machine ID as command-line argument
        machine_id = sys.argv[1].strip()
    else:
        machine_id = input("  Enter Client Machine ID: ").strip()

    if not machine_id:
        print("\n  [ERROR] No Machine ID entered. Exiting.")
        input("\n  Press Enter to close…")
        return

    key = generate_key(machine_id)

    print()
    print(f"  Machine ID   : {machine_id.upper()}")
    print(f"  License Key  : {key}")
    print()
    print("  Send this License Key to your client.")
    print("  It will ONLY work on the PC with that Machine ID.")
    print()
    print("=" * 60)
    input("  Press Enter to close…")


if __name__ == "__main__":
    main()
