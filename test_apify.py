import urllib.request
import json
import ssl

token = "YOUR_APIFY_TOKEN_HERE"

payload = {
    "searchTerms": ["turkcell", "turkcellsikayet"],
    "maxItems": 1,
    "sort": "Latest"
}

url = f"https://api.apify.com/v2/acts/kaitoeasyapi~twitter-x-data-tweet-scraper-pay-per-result-cheapest/run-sync-get-dataset-items?token={token}"

data = json.dumps(payload).encode('utf-8')
req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

print("Sending request to Apify...")
try:
    with urllib.request.urlopen(req, context=ctx, timeout=60) as response:
        print(f"Status Code: {response.status}")
        response_data = response.read().decode('utf-8')
        parsed_data = json.loads(response_data)
        
        with open("apify_result.json", "w", encoding="utf-8") as f:
            json.dump(parsed_data[:2] if isinstance(parsed_data, list) else parsed_data, f, indent=2, ensure_ascii=False)
        print("Response saved to apify_result.json")
except urllib.error.HTTPError as e:
    print(f"HTTP Error: {e.code}")
    error_response = e.read().decode('utf-8')
    print(error_response)
except Exception as e:
    print(f"Exception: {e}")
