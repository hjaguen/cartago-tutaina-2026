# Ojo del Yaguarundí — Centinela Ambiental de Cartago

Proyecto desarrollado en **Cartago TutAIna Hackathon 2026** (Categoría Ambiente).

## 1. El Problema
En Cartago existe una fractura de última milla entre el territorio y la acción ambiental: cuando ocurre un evento en campo (residuos/escombros en riberas, vertimientos o avistamiento/riesgo de fauna en corredores como Parque de la Isleta, Río La Vieja, Zaragoza o Modín), la evidencia nace sin estructura, sin coordenadas útiles y sin protocolo inmediato.

## 2. La Solución
Web app móvil-first de ciencia ciudadana y alerta ambiental temprana:
- Captura en **15 segundos** (foto + audio + GPS).
- Análisis multimodal con IA + motor geoespacial (**distancia Haversine** al corredor ecológico más cercano, detección de clusters `< 400 m` e Índice de Salud del Corredor `0–100`).
- Protocolo inmediato (incluida respuesta por voz) y enrutamiento institucional (CVC DAR Norte, Cartaseo, Bomberos Cartago, Alcaldía) + exportación **GeoJSON / CSV**.

## 3. Estructura del Proyecto
- `backend/` — API multimodal (`/api/analyze`), cálculo geoespacial y exportación GeoJSON/CSV.
- `frontend/` — App móvil-first, mapa vivo de Cartago y tablero institucional.
- `data/` — Catálogo de hitos/corredores de Cartago y canales ambientales locales.

## 4. Ejecución rápida
```bash
cp .env.example .env
# Configurar GEMINI_API_KEY en .env
```
