# SYNTAXE ALGORITHMIQUE - Module 3 TC

---

## 1. VARIABLES ET CONSTANTES

```algo
Variable(Age : Entier)
Variable(Nom : Chaine)
Variable(Moyenne : reel)
Variable(EstMajeur : Booleen)

Constante(PI = 3.14159)
Constante(MAX = 100)
```

---

## 2. INSTRUCTIONS

### Ecrire (affichage)
```algo
Ecrire("Bonjour")
Ecrire("Age = ", Age)
```

### Lire (saisie)
```algo
Lire(Age)
Lire(Nom)
```

### Affectation (=)
```algo
Age = 17
Moyenne = 14.5
Somme = A + B
```

---

## 3. STRUCTURE SÉQUENTIELLE

```algo
Algorithme(Nom)
Variable(A, B, S : Entier)
Debut
    Ecrire("A = ")
    Lire(A)
    Ecrire("B = ")
    Lire(B)
    S = A + B
    Ecrire("Somme = ", S)
Fin
```

---

## 4. STRUCTURE SÉLECTIVE

### Si...Alors
```algo
Si(condition) Alors
    instructions
FinSi
```

### Si...Alors...Sinon
```algo
Si(Note >= 10) Alors
    Ecrire("Admis")
Sinon
    Ecrire("Non Admis")
FinSi
```

### SinonSi
```algo
Si(Note >= 16) Alors
    Ecrire("TB")
SinonSi(Note >= 14) Alors
    Ecrire("B")
SinonSi(Note >= 12) Alors
    Ecrire("AB")
Sinon
    Ecrire("Insuffisant")
FinSi
```

---

## 5. OPÉRATEURS

### Arithmétiques
```
+   Addition
-   Soustraction
*   Multiplication
/   Division
%   Modulo
```

### Comparaison
```
=   Egal
<>  Different
<   Inferieur
>   Superieur
<=  Inferieur ou egal
>=  Superieur ou egal
```

### Logiques
```
Et      ET
Ou      OU
Non     Negation
```

---

## 6. TYPES

- **Entier**: nombres entiers (ex: 5, 0, 100)
- **reel**: nombres decimaux (ex: 3.14, -0.5)
- **Chaine**: texte (ex: "Maroc")
- **Booleen**: Vrai ou Faux

---

## 7. MOTS-CLÉS

| Syntaxe | Description |
|---------|-------------|
| Variable(var : type) | Declaration variable |
| Constante(nom = val) | Declaration constante |
| Debut | Debut corps algo |
| Fin | Fin corps algo |
| Ecrire("texte") | Affichage |
| Lire(var) | Saisie clavier |
| var = expr | Affectation |
| Si(condition) Alors | Condition |
| Sinon | Alternative |
| SinonSi | Condition alternative |
| FinSi | Fin Si |