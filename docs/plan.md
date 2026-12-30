# Szczegółowy plan immich-sudo

Stan: zatwierdzony 2026-12-30, po audycie bezpieczeństwa ([wyniki](security-audit-1.md)). Wdrożenie wymaga osobnej zgody. Niezmienniki `[INV-n]` są w katalogu `invariants/`.

## 1. Cel

Osoba zaufana („operator”, np. wnuczek) pracuje przez ograniczony czas na koncie innej osoby („właściciel”, np. babcia), która potrzebuje pomocy.
Właściciel dostaje powiadomienie. Dziennik zapisuje, kto, na czyim koncie, dlaczego i co zrobił.

## 2. Poziomy

Każdy poziom to **poziom podstawowy i dokładnie jedno dodatkowe uprawnienie**. Poziomy nie sumują się. Operator, który ma wystawić
klucz, nie dostaje przy okazji prawa do trwałego usuwania.

| Poziom | Co dodaje | Klucz Immich | Maks. czas łącznie |
|---|---|---|---|
| `basic` | Duplikaty, albumy, opisy, daty, tagi, osoby, stosy, kosz i przywracanie | `basic` | 240 min |
| `delete` | Trwałe usuwanie zdjęć i opróżnianie kosza | `basic` | 120 min |
| `credentials` | Zmiana hasła, PIN i adresu e-mail | `credentials` | 60 min |
| `keys` | Wystawienie klucza API z ograniczoną listą uprawnień | `keys` | 60 min |

- Rola określa poziomy dla każdej pary operator i właściciel. Brak wpisu oznacza brak dostępu.
- Właściciel tworzy osobny klucz dla każdego typu z kolumny „Klucz Immich”. Bez klucza dany poziom jest niedostępny.
- Zmiana poziomu wymaga zakończenia sesji, nowego logowania i nowego powodu.

### Ograniczenia poziomów, które wynikają z Immich

- **`credentials`:** zmiana hasła wymaga obecnego hasła. Usługa nie resetuje zapomnianego hasła. Robi to administrator w Immich.
  Do resetu usługa potrzebowałaby klucza administratora, który daje władzę nad wszystkimi kontami.
- **`credentials`:** zmiana hasła wylogowuje właściciela ze wszystkich urządzeń. Pasek pokazuje to ostrzeżenie.
- **`credentials`:** zmiana e-maila jest zabroniona, gdy OAuth jest włączony, a konto właściciela nie jest z nim połączone. Immich łączy konta
  OAuth po adresie e-mail, więc taka zmiana pozwala przejąć konto bez hasła.
- **`credentials`:** właściciel z tym poziomem nie może być operatorem. Inaczej przejęcie jego konta otwiera też konta jego podopiecznych.
- **`credentials`:** PIN można zmienić lub usunąć, ale nie ustawić po raz pierwszy. Immich nie pokazuje stanu PIN kluczowi z ograniczeniami.
- **`credentials`:** po 5 błędnych hasłach lub PIN usługa kończy sesję.
- **`credentials`:** passkey i połączenia OAuth nie są dostępne, ponieważ Immich wymaga do nich sesji lub klucza `all`.
- **`keys`:** klucze Immich nie mają terminu ważności i działają poza usługą. Dlatego wolno nadać tylko uprawnienia z listy w punkcie 6.
- **`delete`:** Immich nie odróżnia kosza od trwałego usuwania w uprawnieniach klucza. Granicę wymusza tylko usługa.

## 3. Przebieg

1. Operator otwiera domenę sudo i loguje się hasłem lub przez OAuth. Usługa używa do tego Immich.
   Do adresu OAuth dodaje `prompt=login`. Liczba prób logowania jest ograniczona dla adresu IP i dla konta.
2. Usługa odczytuje ID operatora, a potem kończy sesję w Immich i usuwa jej token z pamięci.
3. Operator wybiera osobę i poziom z listy swoich ról, wpisuje powód (10-200 znaków) i czas: 30, 60, 120 lub 240 minut. Domyślnie 30.
   Na formularz ma 10 minut od logowania. Jedno logowanie wystarcza na jedną sesję sudo.
4. Usługa sprawdza kolejno: rolę, wersję Immich, kosz (włączony, co najmniej 14 dni; nie dotyczy `delete`),
   klucz (właściciel, uprawnienia, brak administratora), możliwość wstrzyknięcia wyglądu, kanał Apprise właściciela.
5. Usługa wysyła powiadomienie z linkiem. Przy `requireConsent: true` czeka na zgodę do 10 minut. Przy `false` od razu otwiera sesję.
6. Operator pracuje. Pasek pokazuje osobę, poziom, czas i przyciski „Przedłuż” oraz „Wróć”.
7. „Przedłuż” dodaje 30 minut, do limitu z tabeli. Usługa ponownie sprawdza rolę i klucz oraz wysyła powiadomienie.
   Przy `requireConsent: true` potrzebna jest nowa zgoda. Bez niej sesja kończy się w dotychczasowym czasie.
8. Po czasie, po „Wróć” lub po unieważnieniu przez właściciela usługa przerywa otwarte połączenia, czyści dane przeglądarki i wysyła podsumowanie: ile zdjęć trafiło do kosza.

Błąd w dowolnym kroku oznacza odmowę.

## 4. Powiadomienia

| Zdarzenie | Kiedy |
|---|---|
| Start i przedłużenie: nazwa, e-mail i ID operatora, poziom, powód, koniec | Przed otwarciem lub przedłużeniem |
| Koniec: liczba zdjęć przeniesionych do kosza | Po sesji. Błąd nie wstrzymuje zakończenia |
| Trwałe usunięcie lub opróżnienie kosza | Przed operacją |
| Zmiana hasła, PIN lub adresu e-mail | Przed operacją |
| Wystawienie klucza: nazwa i uprawnienia | Przed operacją |

- Każde powiadomienie idzie dwoma drogami: do dzwonka w Immich i na urządzenia właściciela przez **Apprise**, np. telefon, e-mail, Telegram.
- Usługa używa kanałów, które właściciel ustawił w Immich 4.0 (Ustawienia konta, Apprise). Nie ma osobnej listy kanałów.
- Właściciel bez działającego kanału Apprise nie może być obsługiwany przez sudo. Wystarczy, że zadziała jeden z jego kanałów.
- Jeśli dzwonek lub wszystkie kanały zawiodą, usługa nie wykonuje operacji (poza zakończeniem sesji).
- Powiadomienie tworzy osobny klucz konta administratora z jednym uprawnieniem `notification.create`.
- Operator nie może oznaczyć powiadomienia jako przeczytane ani go usunąć, na żadnym poziomie.
- Operator nie widzi w sudo adresów Apprise właściciela, ponieważ często zawierają tokeny.

### Zgoda i unieważnienie

Przełącznik `requireConsent` działa dla całej usługi:

| Wartość | Co dostaje właściciel | Kiedy zaczyna się sesja |
|---|---|---|
| `true` (domyślnie) | „Wnuczek prosi o dostęp” i link | Po naciśnięciu „Zezwól” |
| `false` | „Wnuczek uzyskał dostęp” i link | Od razu |

- Link otwiera prostą stronę: kto, poziom, powód, czas i przyciski „Zezwól” i „Odmów” lub „Zakończ dostęp”. Logowanie nie jest potrzebne.
- Samo otwarcie linku nic nie zmienia, ponieważ komunikatory otwierają linki, aby pokazać podgląd.
- Link jest tylko w wiadomości Apprise. Dzwonek zawiera informację bez linku, bo operator może go zobaczyć w sudo.
- „Odmów” i „Zakończ dostęp” blokują tego operatora dla tego konta na 24 godziny. Restart usługi usuwa tę blokadę.
- **Pomyłka:** właściciel może usunąć blokadę wcześniej. Loguje się na domenie sudo swoim kontem Immich i naciska „Odblokuj” przy nazwie
  operatora. Strona po „Odmów” i „Zakończ dostęp” podaje tę instrukcję. Sam link nie wystarcza.
- Odblokowanie nie otwiera sesji. Operator musi wysłać nową prośbę. Właściciel dostaje wiadomość o odblokowaniu.
- Operator może wysłać najwyżej 3 prośby na godzinę.
- Kto ma link, ten decyduje. Właściciel nie może go przekazywać dalej.
- Unieważnienie nie usuwa kluczy API wystawionych na poziomie `keys`.

## 5. Budowa

Jeden proces Node 22, bez zależności, jedna replika. Stan jest tylko w pamięci.

| Plik | Odpowiada za |
|---|---|
| `src/config.mjs` | Odczyt i kontrola pliku z Secret. Błąd zatrzymuje start |
| `src/policy.mjs` | Lista operacji: metoda, ścieżka, poziomy, dozwolone pola, powiadomienie |
| `src/sessions.mjs` | Logowanie, sesje sudo, czas, przedłużenie |
| `src/immich.mjs` | Wywołania Immich: logowanie, wersja, klucz, dzwonek |
| `src/consent.mjs` | Apprise, linki, zgoda, odmowa, unieważnienie |
| `src/server.mjs` | HTTP, CSRF, proxy, nagłówki, wstrzyknięcie, dziennik |
| `public/` | Strona startowa, styl i skrypt matrixa |
| `test/` | Testy, fałszywy Immich, testy Playwright |
| `k8s/` | Manifesty bez prawdziwych wartości |

### Konfiguracja (jeden plik w Kubernetes Secret)

```json
{
  "publicOrigin": "https://sudo.example.com",
  "immichUrl": "http://immich-server:2283",
  "notifyKey": "<klucz z notification.create>",
  "requireConsent": true,
  "apprise": { "url": "http://apprise:8000", "configId": "", "username": "", "password": "" },
  "operators": { "<ID operatora>": { "<ID właściciela>": ["basic", "delete"] } },
  "targets": { "<ID właściciela>": { "basic": "<klucz>", "credentials": "<klucz>", "keys": "<klucz>" } }
}
```

## 6. Lista operacji

Każda inna operacja jest zabroniona. Zapis ma też listę dozwolonych pól w treści. Usługa buduje treść od nowa z tych pól.

| Obszar | Zapis na poziomie `basic` |
|---|---|
| Albumy | Utworzenie (bez `albumUsers`), zmiana nazwy i opisu, dodanie i usunięcie zdjęć z albumu |
| Zdjęcia | Zmiana opisu, daty, miejsca, oceny, ulubionych, widoczności (tylko `timeline` i `archive`), przeniesienie do kosza |
| Kosz | Przywrócenie |
| Duplikaty | Rozwiązanie grupy, odrzucenie grupy |
| Stosy i tagi | Utworzenie, zmiana, przypisanie, rozłączenie |
| Osoby | Nazwa, ukrycie, przypisanie twarzy (bez pola `userId`) |
| Wyszukiwanie i pobieranie | Zapytania `POST`, które tylko czytają dane |

- **Dodatkowo `delete`:** `DELETE /assets` z `force` oraz `POST /trash/empty`.
- **Dodatkowo `credentials`:** `POST /auth/change-password`, `PUT` i `DELETE /auth/pin-code`, `PATCH /users/me` tylko z polami `email` i `name`
  (formularz Immich zawsze wysyła oba).
- **Dodatkowo `keys`:** `POST /api-keys` i odczyt listy kluczy. Usługa dodaje do nazwy przedrostek `[SUDO]`.
  Dozwolone uprawnienia nowego klucza: `asset.read`, `asset.view`, `asset.download`, `asset.upload`, `asset.statistics`,
  `album.create`, `album.read`, `albumAsset.create`, `timeline.read`, `tag.read`, `server.about`, `user.read`.
- **Zabronione na każdym poziomie:** administracja, udostępnianie, linki, partnerzy, workflow, wtyczki, folder zablokowany, sesje, passkey,
  zmiana i rotacja istniejących kluczy, usuwanie całych albumów, łączenie osób (nieodwracalne), zmiana powiadomień,
  wysyłanie plików (`POST /assets`, `/uploads`), ponieważ ich pola omijają kontrolę treści.
- **Odczyt:** lista konkretnych ścieżek i parametrów zapytania. Źródłem jest tabela `rules` w `src/policy.mjs`.
  Dla sesji, passkey, linków publicznych, partnerów i (poza `keys`) kluczy usługa sama odpowiada `[]`.
- Kosz wyłączony w Immich: usuwanie i rozwiązywanie duplikatów działa tylko na poziomie `delete`.

## 7. Wygląd

- Pasek i tło są poza elementem `body`, więc zmiana podstrony ich nie usuwa.
- Tło: animacja znaków na `canvas`. Zdjęcia pozostają czytelne i bez filtrów. Przy `prefers-reduced-motion` animacja nie działa.
- Skrypt ustawia flagę `immich_is_authenticated` dopiero, gdy pasek, tytuł i styl działają. Bez niej interfejs się nie zaloguje.

## 8. Testy

Zasady są w `testing.md`. Najważniejsze scenariusze:

| Obszar | Pozytywny | Negatywny |
|---|---|---|
| Rola | Operator otwiera przypisane konto | Obca osoba, zły poziom, własne konto, konto administratora, dwa starty z jednego logowania |
| Poziomy | Każdy poziom wykonuje swoją operację | Każda operacja dodatkowa na każdym z trzech pozostałych poziomów |
| Czas | Przedłużenie do limitu | Po czasie, ponad limit, dwa przedłużenia naraz, koniec w trakcie wysyłania powiadomienia, pobieranie przerwane na końcu |
| Powiadomienia | Właściciel dostaje treść z powodem, jeden z dwóch kanałów działa | Błąd dzwonka lub wszystkich kanałów, próba usunięcia powiadomienia, zmiana preferencji, wyciek adresów Apprise |
| Zgoda | Zgoda otwiera sesję, tryb bez zgody, unieważnienie w trakcie pobierania, odblokowanie po pomyłce | Odblokowanie przez operatora, przez link lub przez inną osobę, odmowa, brak odpowiedzi, stary lub cudzy link, samo otwarcie linku, czwarta prośba, próba w czasie blokady |
| CSRF | Własna strona | Obcy `Origin`, brak `Origin`, `null` |
| Obejścia | Zwykła ścieżka | Kodowanie, wielkość liter, podwójne klucze JSON, `albumUsers`, `locked`, `hidden`, dodatkowe nagłówki |
| Wygląd | Pasek po zmianie podstrony | Zmieniony HTML, zablokowany skrypt lub styl |
| Sekrety | Dziennik ma komplet pól | Brak kluczy w dzienniku, błędach, HTML i nagłówkach |

## 9. Etapy

| Etap | Wynik | Bramka |
|---|---|---|
| 1. Polityka, sesje, konfiguracja | Moduły, testy, dokładna lista odczytów i uprawnień kluczy w `docs/` | Pokrycie 90% |
| 2. Logowanie, proxy, powiadomienia, zgoda, skan OWASP ZAP | Działająca usługa bez wyglądu | Runda 1: `/security-review`, `/code-review` i [OWASP](owasp.md) |
| 3. Wygląd | Tryb matrix, testy Playwright | Runda 2 |
| 4. Kubernetes | Manifesty, NetworkPolicy, brak tokenu konta usługi, obraz bez root i tylko do odczytu, limity, instrukcja kluczy | Runda 3 |
| 5. Próba z Authentik | Test na Twoim środowisku | Osobna zgoda na wdrożenie |

## 10. Ryzyka, które pozostają

- Kto odczyta Secret, ma dostęp do wszystkich skonfigurowanych kont. Kontrolą jest dostęp do namespace i szyfrowanie etcd.
- Na poziomie `credentials` operator, który zna nowe hasło, może wejść na konto po końcu sesji. To wynika z istoty tego poziomu.
- Dwa ryzyka zaakceptowane: album udostępniony i wystawione klucze API. Opis jest w [accepted-risks.md](accepted-risks.md).
- Apprise potwierdza wysłanie wiadomości, a nie jej przeczytanie. Przy `requireConsent: false` właściciel może jej nie zauważyć.
- Operator może w trakcie sesji pobrać wszystkie zdjęcia. Widzi też zdjęcia, które inni udostępnili właścicielowi. Dziennik to pokaże, ale nie zapobiegnie.
- Pasek chroni uczciwego operatora przed pomyłką. Nie jest zabezpieczeniem przed operatorem, który sam zmieni stronę w przeglądarce.
- Odebranie roli wymaga zmiany Secret i restartu usługi. Restart kończy wszystkie sesje. Konto operatora wyłączone w Immich zachowuje trwającą sesję.
- Immich łączy konta po adresie e-mail. Połącz konta operatorów z Authentik wcześniej i nie pozwól im samodzielnie zmieniać e-maila w Authentik.
- Każda nowa wersja Immich wymaga powtórzenia próby. Usługa odmawia pracy z inną wersją niż v4.0.0.
