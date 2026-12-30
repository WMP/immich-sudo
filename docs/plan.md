# Szczegółowy plan immich-sudo

Stan: projekt do zatwierdzenia. Niezmienniki `[INV-n]` są w katalogu `invariants/`.

## 1. Cel

Osoba zaufana („operator”) pracuje przez ograniczony czas na koncie innej osoby („właściciel”), która potrzebuje pomocy.
Właściciel dostaje powiadomienie. Dziennik zapisuje, kto, na czyim koncie, dlaczego i co zrobił.

## 2. Poziomy

Każdy poziom to **poziom podstawowy i dokładnie jedno dodatkowe uprawnienie**. Poziomy nie sumują się. Operator, który ma wystawić
klucz, nie dostaje przy okazji prawa do trwałego usuwania.

| Poziom | Co dodaje | Klucz Immich | Maks. czas łącznie |
|---|---|---|---|
| `basic` | Duplikaty, albumy, opisy, daty, tagi, osoby, stosy, wysyłanie, kosz i przywracanie | `basic` | 240 min |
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
- **`credentials`:** passkey i połączenia OAuth nie są dostępne, ponieważ Immich wymaga do nich sesji lub klucza `all`.
- **`keys`:** klucze Immich nie mają terminu ważności i działają poza usługą. Dlatego wolno nadać tylko uprawnienia z listy w punkcie 6.
- **`delete`:** Immich nie odróżnia kosza od trwałego usuwania w uprawnieniach klucza. Granicę wymusza tylko usługa.

## 3. Przebieg

1. Operator otwiera domenę sudo i loguje się hasłem lub przez OAuth. Usługa używa do tego Immich.
2. Usługa odczytuje ID operatora, a potem kończy sesję w Immich i usuwa jej token z pamięci.
3. Operator wybiera osobę i poziom z listy swoich ról, wpisuje powód (10-200 znaków) i czas: 30, 60, 120 lub 240 minut. Domyślnie 30.
   Na formularz ma 10 minut od logowania. Jedno logowanie wystarcza na jedną sesję sudo.
4. Usługa sprawdza kolejno: rolę, wersję Immich, klucz (właściciel, uprawnienia, brak administratora), możliwość wstrzyknięcia wyglądu.
5. Usługa wysyła powiadomienie do właściciela. Dopiero potem otwiera sesję.
6. Operator pracuje. Pasek pokazuje osobę, poziom, czas i przyciski „Przedłuż” oraz „Wróć”.
7. „Przedłuż” dodaje 30 minut, do limitu z tabeli. Usługa ponownie sprawdza rolę i klucz oraz wysyła powiadomienie.
8. Po czasie lub po „Wróć” usługa przerywa otwarte połączenia i czyści dane przeglądarki.

Błąd w dowolnym kroku oznacza odmowę.

## 4. Powiadomienia

| Zdarzenie | Kiedy |
|---|---|
| Start i przedłużenie: operator, poziom, powód, koniec | Przed otwarciem lub przedłużeniem |
| Trwałe usunięcie lub opróżnienie kosza | Przed operacją |
| Zmiana hasła, PIN lub adresu e-mail | Przed operacją |
| Wystawienie klucza: nazwa i uprawnienia | Przed operacją |

- Jeśli Immich nie przyjmie powiadomienia, usługa nie wykonuje operacji.
- Powiadomienie tworzy osobny klucz konta administratora z jednym uprawnieniem `notification.create`.
- Operator nie może oznaczyć powiadomienia jako przeczytane ani go usunąć, na żadnym poziomie.
- Kanałem jest dzwonek w Immich. Immich nie wysyła takiego powiadomienia e-mailem.

## 5. Budowa

Jeden proces Node 22, bez zależności, jedna replika. Stan jest tylko w pamięci.

| Plik | Odpowiada za |
|---|---|
| `src/config.mjs` | Odczyt i kontrola pliku z Secret. Błąd zatrzymuje start |
| `src/policy.mjs` | Lista operacji: metoda, ścieżka, poziomy, dozwolone pola, powiadomienie |
| `src/sessions.mjs` | Logowanie, sesje sudo, czas, przedłużenie |
| `src/immich.mjs` | Wywołania Immich: logowanie, wersja, klucz, powiadomienie |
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
  "operators": { "<ID operatora>": { "<ID właściciela>": ["basic", "delete"] } },
  "targets": { "<ID właściciela>": { "basic": "<klucz>", "credentials": "<klucz>", "keys": "<klucz>" } }
}
```

## 6. Lista operacji

Każda inna operacja jest zabroniona. Zapis ma też listę dozwolonych pól w treści. Usługa buduje treść od nowa z tych pól.

| Obszar | Zapis na poziomie `basic` |
|---|---|
| Albumy | Utworzenie (bez `albumUsers`), zmiana nazwy i opisu, dodanie i usunięcie zdjęć z albumu |
| Zdjęcia | Wysłanie, zmiana opisu, daty, miejsca, oceny, ulubionych i archiwum (bez `visibility: locked`), przeniesienie do kosza |
| Kosz | Przywrócenie |
| Duplikaty | Rozwiązanie grupy, odrzucenie grupy |
| Stosy i tagi | Utworzenie, zmiana, przypisanie, rozłączenie |
| Osoby | Nazwa, ukrycie, połączenie, przypisanie twarzy |
| Wyszukiwanie i pobieranie | Zapytania `POST`, które tylko czytają dane |

- **Dodatkowo `delete`:** `DELETE /assets` z `force` oraz `POST /trash/empty`.
- **Dodatkowo `credentials`:** `POST /auth/change-password`, `POST`, `PUT` i `DELETE /auth/pin-code`, `PATCH /users/me` tylko z polem `email`.
- **Dodatkowo `keys`:** `POST /api-keys` i odczyt listy kluczy. Usługa dodaje do nazwy przedrostek `[SUDO]`.
  Dozwolone uprawnienia nowego klucza: `asset.read`, `asset.view`, `asset.download`, `asset.upload`, `asset.statistics`, `album.create`,
  `album.read`, `albumAsset.create`, `timeline.read`, `tag.read`, `server.about`, `user.read`.
- **Zabronione na każdym poziomie:** administracja, udostępnianie, linki, partnerzy, workflow, wtyczki, folder zablokowany, sesje, passkey,
  zmiana i rotacja istniejących kluczy, usuwanie całych albumów, zmiana powiadomień.
- **Odczyt:** lista konkretnych ścieżek. Dla sesji, passkey i (poza `keys`) kluczy usługa sama odpowiada `[]`, aby ustawienia się otwierały.
- Kosz wyłączony w Immich: usuwanie i rozwiązywanie duplikatów działa tylko na poziomie `delete`.

## 7. Wygląd

- Pasek i tło są poza elementem `body`, więc zmiana podstrony ich nie usuwa.
- Tło: animacja znaków na `canvas`. Zdjęcia pozostają czytelne i bez filtrów. Przy `prefers-reduced-motion` animacja nie działa.
- Skrypt ustawia flagę `immich_is_authenticated` dopiero, gdy pasek, tytuł i styl działają. Bez niej interfejs się nie zaloguje.

## 8. Testy

Zasady są w `testing.md`. Najważniejsze scenariusze:

| Obszar | Pozytywny | Negatywny |
|---|---|---|
| Rola | Operator otwiera przypisane konto | Obca osoba, zły poziom, własne konto, konto administratora, rola odebrana w trakcie |
| Poziomy | Każdy poziom wykonuje swoją operację | Każda operacja dodatkowa na każdym z trzech pozostałych poziomów |
| Czas | Przedłużenie do limitu | Po czasie, ponad limit, po odebraniu roli, pobieranie przerwane na końcu |
| Powiadomienia | Właściciel dostaje treść z powodem | Błąd Immich blokuje operację, próba usunięcia powiadomienia |
| CSRF | Własna strona | Obcy `Origin`, brak `Origin`, `null` |
| Obejścia | Zwykła ścieżka | Kodowanie, wielkość liter, podwójne klucze JSON, `albumUsers`, `locked`, dodatkowe nagłówki |
| Wygląd | Pasek po zmianie podstrony | Zmieniony HTML, zablokowany skrypt lub styl |
| Sekrety | Dziennik ma komplet pól | Brak kluczy w dzienniku, błędach, HTML i nagłówkach |

## 9. Etapy

| Etap | Wynik | Bramka |
|---|---|---|
| 1. Polityka, sesje, konfiguracja | Moduły i testy | Pokrycie 90% |
| 2. Logowanie, proxy, powiadomienia | Działająca usługa bez wyglądu | Runda 1: `/security-review` i `/code-review` |
| 3. Wygląd | Tryb matrix, testy Playwright | Runda 2 |
| 4. Kubernetes | Manifesty, obraz bez root, instrukcja kluczy | Runda 3 |
| 5. Próba z Authentik | Test na Twoim środowisku | Osobna zgoda na wdrożenie |

## 10. Ryzyka, które pozostają

- Kto odczyta Secret, ma dostęp do wszystkich skonfigurowanych kont. Kontrolą jest dostęp do namespace i szyfrowanie etcd.
- Na poziomie `credentials` operator, który zna nowe hasło, może wejść na konto po końcu sesji. To wynika z istoty tego poziomu.
- Wystawiony klucz API działa do ręcznego usunięcia. Właściciel dostaje powiadomienie z jego nazwą.
- Właściciel nietechniczny może nie zauważyć dzwonka w Immich.
- Każda nowa wersja Immich wymaga powtórzenia próby. Usługa odmawia pracy z inną wersją niż v4.0.0.
