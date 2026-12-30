# Ryzyka zaakceptowane przez właściciela projektu

Decyzja: 2026-12-30. Nie zgłaszaj tych punktów ponownie jako błędów i nie dodawaj dla nich blokad bez nowej decyzji.

- **Pomocnik** (w kodzie `operator`): osoba, która pomaga, np. wnuczek.
- **Osoba wspierana** (w kodzie `target`): osoba, której konto jest obsługiwane, np. babcia.

## R1. Album udostępniony (audyt 1, B1)

**Co może się stać:** pomocnik na swoim koncie tworzy album i daje osobie wspieranej prawo dodawania zdjęć. Potem w sudo dodaje do niego jej
zdjęcia. Po sesji nadal je widzi. Tak samo działa album osoby wspieranej, który jest już udostępniony lub ma publiczny link.

**Skutek:** dostęp do wybranych zdjęć trwa po końcu sesji, do usunięcia ich z albumu.

**Dlaczego akceptujemy:** pomocnik jest osobą zaufaną i w czasie sesji może pobrać te same zdjęcia. Praca z albumami rodzinnymi jest potrzebna.

**Co nadal chroni:** rola, powód, powiadomienie, link do unieważnienia i dziennik. Sudo nie tworzy nowych udostępnień: linków,
partnerów ani członków albumu.

**Jak cofnąć:** osoba wspierana usuwa zdjęcia z albumu lub opuszcza album.

## R2. Klucz API wystawiony na poziomie `keys` (audyt 1, B2)

**Co może się stać:** pomocnik wystawia klucz API do konta osoby wspieranej. Klucz łączy się z Immich bezpośrednio. Nie obowiązują go blokady,
limit czasu, unieważnienie sudo ani dziennik tej usługi. Klucz może czytać zdjęcia, a z `album.create` także je udostępnić.

**Skutek:** dostęp trwa, aż ktoś usunie klucz. Klucze Immich nie mają terminu ważności.

**Dlaczego akceptujemy:** do tego służy osobny poziom `keys`. Administrator nadaje go świadomie, tylko wybranym osobom.

**Co nadal chroni:** klucz nie może mieć uprawnień `all`, tworzenia kluczy, usuwania, zmiany danych konta, linków publicznych ani partnerów.
Osoba wspierana dostaje powiadomienie z nazwą i uprawnieniami klucza.

**Jak cofnąć:** osoba wspierana usuwa klucz w ustawieniach konta. **Link unieważniający sudo nie usuwa wystawionych kluczy.**
