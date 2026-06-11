import urllib.request
import json
import ssl

token = "YOUR_APIFY_TOKEN"

# Try apimaestro/linkedin-posts-search-scraper-no-cookies
payload = {
    "keywords": ["turkcell"],
    "maxResults": 3,
    "sortBy": "date_posted"
}

url = f"https://api.apify.com/v2/acts/apimaestro~linkedin-posts-search-scraper-no-cookies/run-sync-get-dataset-items?token={token}"

data = json.dumps(payload).encode('utf-8')
req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

print("Sending request to Apify (LinkedIn - apimaestro)...")
try:
    with urllib.request.urlopen(req, context=ctx, timeout=180) as response:
        print(f"Status Code: {response.status}")
        response_data = response.read().decode('utf-8')
        parsed_data = json.loads(response_data)
        
        with open("linkedin_result2.json", "w", encoding="utf-8") as f:
            json.dump(parsed_data[:3] if isinstance(parsed_data, list) else parsed_data, f, indent=2, ensure_ascii=False)
        print(f"Response saved ({len(parsed_data) if isinstance(parsed_data, list) else 'object'} items)")
        
        # Show just the text fields
        if isinstance(parsed_data, list):
            for i, item in enumerate(parsed_data[:3]):
                # try common field names
                text = item.get("text") or item.get("content") or item.get("postText") or item.get("commentary") or "NO TEXT FIELD"
                print(f"\n--- Item {i+1} ---")
                print(f"Fields: {list(item.keys())[:15]}")
                print(f"Text: {text[:200]}...")
except urllib.error.HTTPError as e:
    print(f"HTTP Error: {e.code}")
    error_response = e.read().decode('utf-8')
    print(error_response[:500])
except Exception as e:
    print(f"Exception: {e}")
