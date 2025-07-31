# 🚀 Guía de Despliegue - Portafolio Edwin Mejía

## 📋 Opciones de Despliegue Gratuito

### 1. **GitHub Pages (Recomendado)**

#### Pasos:
1. **Crear repositorio en GitHub:**
   ```bash
   # En tu terminal
   git init
   git add .
   git commit -m "Initial commit - Portfolio Edwin Mejía"
   ```

2. **Subir a GitHub:**
   - Ve a [github.com](https://github.com)
   - Crea un nuevo repositorio: `edwin-portfolio`
   - Sigue las instrucciones para subir tu código

3. **Activar GitHub Pages:**
   - Ve a Settings > Pages
   - Source: Deploy from a branch
   - Branch: main
   - Folder: / (root)
   - Save

4. **Tu sitio estará en:** `https://tuusuario.github.io/edwin-portfolio`

---

### 2. **Netlify (Alternativa Excelente)**

#### Pasos:
1. **Crear cuenta en [netlify.com](https://netlify.com)**
2. **Drag & Drop:**
   - Arrastra tu carpeta del portafolio a Netlify
   - Se desplegará automáticamente
3. **O conectar GitHub:**
   - Connect to Git
   - Selecciona tu repositorio
   - Deploy automático

---

### 3. **Vercel (Para React/Next.js en el futuro)**

#### Pasos:
1. **Crear cuenta en [vercel.com](https://vercel.com)**
2. **Importar proyecto:**
   - Import Git Repository
   - Selecciona tu repositorio
   - Deploy automático

---

## 🛠️ Preparación del Proyecto

### 1. **Verificar estructura:**
```
portfolio/
├── index.html
├── styles/
│   └── main.css
├── scripts/
│   └── main.js
├── assets/
│   ├── images/
│   │   └── profile.jpg
│   ├── documents/
│   │   └── Edwin_Mejia_CV.pdf
│   └── icons/
└── README.md
```

### 2. **Agregar tu CV:**
- Coloca tu archivo PDF en: `assets/documents/Edwin_Mejia_CV.pdf`

### 3. **Actualizar enlaces:**
- GitHub: `https://github.com/tuusuario`
- LinkedIn: `https://linkedin.com/in/tuusuario`

---

## 📝 Comandos Git (Si usas GitHub Pages)

```bash
# Inicializar repositorio
git init

# Agregar archivos
git add .

# Primer commit
git commit -m "Initial commit - Portfolio Edwin Mejía"

# Agregar repositorio remoto (reemplaza con tu URL)
git remote add origin https://github.com/tuusuario/edwin-portfolio.git

# Subir a GitHub
git branch -M main
git push -u origin main
```

---

## 🔧 Configuración Adicional

### 1. **Dominio personalizado (Opcional):**
- Comprar dominio: `edwinmejia.dev` o similar
- Configurar en GitHub Pages o Netlify

### 2. **SEO básico:**
- Agregar meta tags en `index.html`
- Optimizar imágenes
- Agregar sitemap

### 3. **Analytics (Opcional):**
- Google Analytics
- Google Search Console

---

## ✅ Checklist de Despliegue

- [ ] CV en PDF agregado
- [ ] Enlaces de redes sociales actualizados
- [ ] Imagen de perfil incluida
- [ ] Repositorio creado en GitHub
- [ ] Código subido a GitHub
- [ ] GitHub Pages activado
- [ ] Sitio funcionando correctamente
- [ ] Enlaces de contacto probados
- [ ] Descarga de CV funcionando

---

## 🎯 URLs Finales

- **GitHub Pages:** `https://tuusuario.github.io/edwin-portfolio`
- **Netlify:** `https://edwin-portfolio.netlify.app`
- **Dominio personalizado:** `https://edwinmejia.dev` (opcional)

---

## 🆘 Solución de Problemas

### Si el CV no se descarga:
- Verificar que el archivo esté en `assets/documents/`
- Nombre exacto: `Edwin_Mejia_CV.pdf`

### Si las imágenes no cargan:
- Verificar rutas relativas
- Comprobar que los archivos estén incluidos en el repositorio

### Si GitHub Pages no funciona:
- Verificar que el repositorio sea público
- Comprobar que la rama sea `main`
- Revisar la configuración en Settings > Pages

---

**¡Tu portafolio estará online en minutos! 🚀** 