import os
import json
from PIL import Image
import imagehash


HASHES_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "uploaded_hashes.json")


def _load_hashes():
    if os.path.exists(HASHES_FILE):
        with open(HASHES_FILE, "r") as f:
            return json.load(f)
    return []


def _save_hashes(hashes):
    with open(HASHES_FILE, "w") as f:
        json.dump(hashes, f, indent=2)


def check_image_authenticity(image_path: str) -> dict:
    """
    Check image authenticity using EXIF metadata and perceptual hashing.
    
    Returns:
        dict with keys: is_duplicate (bool), phash (str), exif_present (bool)
    """
    if not os.path.exists(image_path):
        raise FileNotFoundError(f"Image not found: {image_path}")
    
    img = Image.open(image_path)
    
    # Check EXIF metadata
    exif_present = False
    try:
        exif_data = img._getexif()
        if exif_data:
            exif_present = True
    except Exception:
        pass
    
    # Compute perceptual hash
    phash = str(imagehash.phash(img))
    
    # Compare against stored hashes
    stored_hashes = _load_hashes()
    is_duplicate = False
    for stored in stored_hashes:
        distance = imagehash.hex_to_hash(phash) - imagehash.hex_to_hash(stored)
        if distance <= 5:
            is_duplicate = True
            break
    
    if not is_duplicate:
        stored_hashes.append(phash)
        _save_hashes(stored_hashes)
    
    return {
        "is_duplicate": is_duplicate,
        "phash": phash,
        "exif_present": exif_present
    }