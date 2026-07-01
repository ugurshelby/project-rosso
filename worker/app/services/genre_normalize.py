"""Ham tür/etiket → kanonik tür sözlüğü.

Deezer kaba tür ('Rap/Hip Hop', 'Pop') ve Last.fm ham etiket ('arabesk',
'Turkish Rap', 'All', 'baba') çıktıları farklı formatlarda. normalize_genres
bunları sabit bir kanonik tür kümesine eşler; eşleşmeyen/gürültü etiketler
düşürülür (recap tutarlılığı). Sonuç: dedup'lanmış kanonik tür listesi.
"""
from __future__ import annotations

# Kanonik tür → o türe eşlenen lowercase alias'lar.
# Eşleşmeyen etiket (sözlükte yok) → düşürülür.
_CANONICAL_ALIASES: dict[str, set[str]] = {
    "pop": {"pop", "turkish pop", "türkçe pop", "synthpop", "dance pop", "electropop"},
    "hip-hop": {"hip-hop", "hip hop", "rap", "rap/hip hop", "turkish rap", "türkçe rap",
                "trap", "rap français", "gangsta rap"},
    "rock": {"rock", "classic rock", "hard rock", "türkçe rock"},
    "anadolu rock": {"anadolu rock", "anatolian rock", "anatolian pop"},
    "alternatif": {"alternatif", "alternative", "alternative rock", "indie rock"},
    "indie": {"indie", "indie pop"},
    "metal": {"metal", "heavy metal", "death metal", "black metal", "nu metal", "metalcore"},
    "elektronik": {"elektronik", "electronic", "edm", "house", "techno", "tekno", "dubstep"},
    "r&b": {"r&b", "rnb", "rhythm and blues", "contemporary r&b"},
    "soul": {"soul", "neo-soul", "neo soul"},
    "jazz": {"jazz", "smooth jazz"},
    "klasik": {"klasik", "classical", "classical music", "orchestral"},
    "arabesk": {"arabesk", "damar", "arabesque"},
    "türk sanat müziği": {"türk sanat müziği", "türk sanat musikisi", "turk sanat musikisi",
                          "tsm", "turkish classical music", "sanat müziği"},
    "türk halk müziği": {"türk halk müziği", "turkish folk", "thm", "halk müziği"},
    "folk": {"folk", "singer-songwriter", "acoustic", "folk rock"},
    "reggae": {"reggae", "ska", "dancehall"},
    "latin": {"latin", "reggaeton", "salsa", "bossa nova"},
    "country": {"country", "americana"},
    "blues": {"blues"},
    "punk": {"punk", "punk rock", "pop punk"},
    "post-rock": {"post-rock", "post rock"},
}

# Hızlı arama için tersine harita: alias → kanonik
_ALIAS_TO_CANONICAL: dict[str, str] = {
    alias: canonical
    for canonical, aliases in _CANONICAL_ALIASES.items()
    for alias in aliases
}


def normalize_genres(raw: list[str] | None) -> list[str]:
    """Ham tür/etiket listesini kanonik türlere eşle (union, dedup, sıra korunur).

    Eşleşmeyen/gürültü etiketler ('All', 'baba', sanatçı adı, sözlükte olmayan)
    düşürülür. Büyük/küçük harf duyarsız.
    """
    if not raw:
        return []

    result: list[str] = []
    for tag in raw:
        if not isinstance(tag, str):
            continue
        key = tag.strip().lower()
        canonical = _ALIAS_TO_CANONICAL.get(key)
        if canonical and canonical not in result:
            result.append(canonical)
    return result
