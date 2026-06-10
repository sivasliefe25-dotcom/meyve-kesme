# Neon Slicer

**Neon Slicer**, Fruit Ninja mekaniklerine dayalı, **herhangi bir giriş veya tıklama ekranı barındırmayan**, açılır açılmaz doğrudan oynanabilen mobil uyumlu bir HTML5 meyve kesme oyunudur.

## 🚀 Oyunu Çalıştırma

1. `neon-slicer` klasöründeki **`index.html`** dosyasına çift tıklayarak oyunu bilgisayarınızda veya tarayıcı yüklü herhangi bir cihazda anında başlatabilirsiniz.
2. Oyun açıldığı an aşağıdan meyveler fırlamaya başlar.

---

## 🌐 GitHub Pages Üzerinde Yayınlama (Mobil Cihazlarda Oynamak İçin)

Oyunu telefonunuzda (özellikle iPhone 17 Pro Max gibi ekranlarda) test etmek için aşağıdaki adımlarla ücretsiz yayınlayabilirsiniz:

1. [GitHub](https://github.com) hesabınızda yeni ve **Public** (Açık) bir depo (repository) oluşturun (örneğin: `neon-slicer`).
2. Klasörün içindeki tüm dosyaları (`index.html`, `style.css`, `game.js` ve `README.md`) sürükleyerek deponuza yükleyin.
3. Alttaki **`Commit changes`** butonuna tıklayın.
4. Depodaki **Settings** (Ayarlar) sekmesine gidin. Sol menüden **Pages** seçeneğini bulun.
5. **Branch** ayarındaki **`None`** değerini **`main`** yapıp kaydedin.
6. Birkaç dakika içinde yayına girecektir. Bağlantı adresiniz:  
   `https://<kullanici-adiniz>.github.io/neon-slicer/`

Bu linki telefonunuza gönderip Safari veya Chrome tarayıcılarında açarak ekranı kaydırıp meyveleri dilimleyebilirsiniz.

---

## 🎮 Oynanış ve Kontroller

### Fare / Dokunmatik Kontroller
- **Meyveleri Kesme**: Ekran üzerinde parmağınızı kaydırarak (mobilde sürükleyerek, PC'de farenin sol tuşuna basılı tutup sürükleyerek) parlayan lazer kılıcıyla meyveleri dilimleyin.
- **Bombalardan Kaçın**: Aralarda fırlayan kırmızı-siyah bombaları kesmeyin! Bombayı kesmek doğrudan **Game Over** (Oyun Bitti) ekranına sebep olur.
- **Canlar**: Toplamda **3 canınız** vardır. Herhangi bir meyveyi kesmeden ekranın altına düşürürseniz 1 can kaybedersiniz (Bombalar can götürmez, düşebilirler).
- Canlarınız bittiğinde veya bomba patladığında **PLAY AGAIN** butonuna dokunarak doğrudan yeni oyuna anında geçiş yapabilirsiniz.

## 🛠️ Teknik Çözümler ve Mobil Uyum

- **Sıfır Gecikmeli Kaydırma**: iOS Safari'deki kaydırma (scroll) veya çift dokunma yakınlaştırmalarını engelleyen mobil optimize dokunmatik olay yönetimi.
- **Segment-Çember Kesişim Matematiği**: Hızlı kaydırmalarda bile dilimlemenin kaçırılmaması için iki kare arasındaki kaydırma doğrusunu meyve çemberlerine projekte eden vektör matematiği algoritması.
- **Fiziksel Ayrılma Efekti**: Meyveler kesildiği an, kesim açınıza dik doğrultuda iki yarım parçaya ayrılıp yerçekimi ivmesiyle aşağı doğru süzülürler.
- **Web Audio API**: Meyve dilimleme esnasında kılıç savurma (swoosh), meyve patlama (splat) ve bomba patlama (deep rumble) efektleri tarayıcı tarafından sentezlenir.
