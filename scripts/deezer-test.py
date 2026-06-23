import requests
import json
import time

# Sizin gerçek Supabase çıktınızdan ayıkladığım 35 Türk sanatçı
artists_to_test = [
    "Madrigal", "Dolu Kadehi Ters Tut", "M Lisa", "Motive", "BEGE", 
    "Bengü", "Belki Biraz", "Mavi Gri", "Mavi", "Kenan Doğulu", 
    "UZI", "mor ve ötesi", "Adamlar", "Mabel Matiz", "Ati242", 
    "Skapova", "Murat Dalkılıç", "Hande Yener", "Dedublüman", "Aspova", 
    "Selin", "Sertab Erener", "Batu Akdeniz", "Elyas & Taha", "Tanerman", 
    "Ezhel", "Stabil", "Murat Boz", "Batuhan Kordel", "Lvbel C5", 
    "Duman", "Göksel", "Şebnem Ferah", "Yaşlı Amca", "maNga"
]

coverage_count = 0
results = {}

print("Deezer API 'Türk Sanatçı Sample Testi' Başlatılıyor...\n")

for artist in artists_to_test:
    url = "https://api.deezer.com/search/artist"
    try:
        # Deezer API herkese açık olduğu için token/key gerektirmez
        response = requests.get(url, params={"q": artist}, timeout=5).json()
        
        if response.get("data") and len(response["data"]) > 0:
            top_match = response["data"][0]
            results[artist] = {
                "status": "MATCHED",
                "deezer_name": top_match["name"],
                "deezer_id": top_match["id"],
                "link": top_match["link"]
            }
            coverage_count += 1
        else:
            results[artist] = {
                "status": "NOT_FOUND",
                "deezer_name": None,
                "deezer_id": None
            }
    except Exception as e:
        results[artist] = {"status": "ERROR", "error": str(e)}
        
    # API sınırlarına takılmamak için kısa bir bekleme
    time.sleep(0.1)

# Detaylı JSON çıktısını ekrana bas
print(json.dumps(results, indent=2, ensure_ascii=False))

# Coverage (Kapsama) Oranı Hesaplama
total_tested = len(artists_to_test)
coverage_rate = (coverage_count / total_tested) * 100

print("\n" + "="*40)
print("             ARAŞTIRMA RAPORU          ")
print("="*40)
print(f"Test Edilen Toplam Sanatçı Sayısı : {total_tested}")
print(f"Deezer'da Başarıyla Bulunan       : {coverage_count}")
print(f"Deezer Kapsama Oranı (Coverage)   : %{coverage_rate:.2f}")
print("="*40)