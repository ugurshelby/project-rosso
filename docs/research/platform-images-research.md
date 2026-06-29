Projenizde kullanıcılarınıza en sevdikleri şarkı, albüm ve sanatçıları listelerken kullanabileceğiniz kapak görsellerini her üç platformun (Spotify, Apple Music ve YouTube) API'lerinden doğrudan çekmeniz mümkündür.
Platformların bu görselleri nasıl sağladığına ve projenizde kullanırken dikkat etmeniz gereken çok önemli tasarım kurallarına aşağıda detaylıca değiniyorum:
1. Platformlardan Görsellerin Çekilmesi
Spotify: API üzerinden yaptığınız sorgularda albüm (album) ve sanatçı (artist) nesneleri içerisinde bir images dizisi (array) döner
. Bu dizi genellikle görselin üç farklı boyutunu (büyük, orta, küçük olmak üzere ve en büyüğü ilk sırada) içerir
. Şarkıların (track) kendi özel görseli olmaz; görsel bilgisi o şarkının bağlı olduğu albüm nesnesinin (album.images) içinden alınır
. Küçük bir uyarı: Çalma listesi (playlist) görselleri URL olarak döner ancak bu URL'ler geçicidir ve 24 saatten kısa bir süre içinde geçerliliğini yitirir
.
Apple Music: Sanatçılar, albümler ve şarkılar için API Artwork adında standart bir nesne döndürür
. Bu nesne sadece görselin URL'sini barındırmakla kalmaz; aynı zamanda maksimum genişlik, yükseklik ve tasarımda kullanabilmeniz için görselin arka plan rengi (bgColor) ve uyumlu metin renklerini (textColor1, textColor2 vs.) de sağlar
. Apple Music görsellerini bu özelliklerle dinamik boyutlarda çekebilirsiniz
.
YouTube / YouTube Music: Kaynaklar için thumbnails (küçük resimler) nesnesi döndürülür
. Orijinal yüklenen dosyanın çözünürlüğüne bağlı olarak default, medium, high, standard ve maxres gibi farklı kalite ve boyutlarda (örneğin 120x90, 320x180, 1280x720) resim URL'leri elde edebilirsiniz
.
2. Projeye Eklerken Uyulması Gereken Kurallar (Çok Önemli)
Bu görselleri kendi projenizde kullanırken, platformların (özellikle Spotify ve Apple Music'in) geliştirici sözleşmelerinde (Developer Policy) çok katı kuralları vardır. Projenizin lisans sorunları veya API erişimi engeliyle karşılaşmaması için şu tasarım ve kullanım kurallarına uymak zorundasınız:
Değişiklik Yasağı (Orijinalliği Koruma): Görselleri hiçbir şekilde kırpmamalısınız (crop)
. Görsellerin üzerine kendi logonuzu, metninizi veya herhangi bir simge koymamalı; görselleri bulanıklaştırmamalı (blur) veya üzerlerine renk/katman (overlay) eklememelisiniz
. Kapak görseli veya sanatçı fotoğrafı her zaman orijinal haliyle sergilenmelidir
.
Köşe Yuvarlama (Spotify Tasarım Kuralı): Spotify, albüm kapaklarının keskin köşeli olarak değil, arayüzdeki diğer bileşenlerle optik bir uyum sağlaması adına yuvarlatılmış köşelerle gösterilmesini şart koşar. Küçük ve orta ekranlı cihazlar için 4px, büyük ekranlı cihazlar için 8px köşe yarıçapı (border-radius) uygulanmalıdır
.
Logolu Atıf ve Yönlendirme: Çektiğiniz bir albüm veya sanatçı görselini kullanıcıya gösteriyorsanız, bu görselin yanında içeriğin kaynağını belirten (örn. Spotify logosu veya ikonu) bir atıf bulunması zorunludur
. Ek olarak, görselin yakınında bir yerde (veya görselin kendisine tıklanarak) kullanıcının o şarkıyı/albümü orijinal platformda (örneğin Spotify uygulamasında) açmasını sağlayan bir link (bağlantı) verilmelidir
.
Depolama (Caching) Kısıtlaması: İndirdiğiniz kapak görsellerini ve metadata'ları kendi veritabanınızda veya sunucunuzda kalıcı olarak depolamanız yasaktır. Görselleri sadece uygulamanızın anlık çalışması için gerektiği kadar (geçici önbellek / caching) tutmalısınız
.
Özetle, API'ler projeniz için gerekli tüm kapak ve profil görsellerini URL olarak sunmaktadır. Bu URL'leri uygulamanızda doğrudan kullanarak (kendi sunucunuza indirmeden ve resimleri modifiye etmeden) güvenli bir şekilde kullanıcılarınıza sergileyebilirsiniz.