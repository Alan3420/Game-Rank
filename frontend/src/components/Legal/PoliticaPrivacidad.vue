<template>
  <div class="terminos-page card-world">

    <header class="terminos-hero">
      <h1>{{ $t('legal.privacidad.titulo') }}</h1>
      <p>{{ $t('legal.privacidad.fecha') }}
        <router-link to="/terminos" class="terminos-inline-link">{{ $t('legal.privacidad.enlace') }}</router-link></p>
    </header>

    <div class="terminos-layout">

      <aside class="terminos-toc">
        <h2 id="toc-title" class="toc-title">{{ $t('legal.contenido') }}</h2>
        <nav aria-labelledby="toc-title">
          <a
            v-for="seccion in secciones"
            :key="seccion.id"
            :href="'#' + seccion.id"
            class="toc-link"
            :class="{ 'is-active': seccionActiva === seccion.id }"
            :aria-current="seccionActiva === seccion.id ? 'location' : null"
            @click.prevent="desplazarASeccion(seccion.id)"
          >
            <span class="toc-num">{{ seccion.num }}</span>
            {{ seccion.titulo }}
          </a>
        </nav>
      </aside>

      <article v-if="$idioma.actual === 'es'" class="terminos-content">

        <section id="quienes" class="terminos-section">
          <div class="section-num">01</div>
          <h2>Quiénes somos</h2>
          <p>
            Game Rank es un proyecto personal, gratuito y sin ánimo de lucro creado y gestionado por
            Alan Novas Mateo, responsable de los datos personales descritos aquí.
            Esta política explica qué datos trata la Plataforma, para qué y qué puedes hacer al respecto.
          </p>
          <p>
            Está escrita para describir cómo funciona Game Rank hoy. Si algo de lo que dice deja de
            ser cierto, se actualizará la política, no al revés.
          </p>
        </section>

        <section id="que-recogemos" class="terminos-section">
          <div class="section-num">02</div>
          <h2>Qué recogemos</h2>
          <p>Solo lo que nos das al usar tu cuenta:</p>
          <ul class="terminos-list">
            <li><strong>Datos de la cuenta:</strong> nombre, apellidos, apodo y correo electrónico.</li>
            <li><strong>Contraseña:</strong> se guarda solo como un hash de un solo sentido. Nadie, ni siquiera nosotros, puede leerla. Las cuentas creadas con Google no tienen.</li>
            <li><strong>Si entras con Google:</strong> Google nos envía tu nombre, apellidos, correo y el identificador de tu cuenta de Google. Guardamos esos datos. No recibimos tu contraseña de Google ni acceso a nada más de tu cuenta, y no guardamos tu foto.</li>
            <li><strong>Registros de la cuenta:</strong> la fecha de registro, tu rol (usuario o administrador) y si tu galería es pública.</li>
            <li><strong>Tu galería:</strong> los juegos que añades, el estado que les das (pendiente, jugando, en pausa, completado) y la fecha en que los añadiste.</li>
            <li><strong>Tus reseñas:</strong> el texto, la nota y las fechas en que las escribiste o editaste.</li>
            <li><strong>Tu reto diario:</strong> los intentos, pases y el resultado de cada día, que forman tu historial y tu racha.</li>
          </ul>
          <p>
            Navegar por el catálogo sin cuenta no crea ningún registro sobre ti en nuestra base de datos.
          </p>
        </section>

        <section id="que-no" class="terminos-section">
          <div class="section-num">03</div>
          <h2>Qué no recogemos</h2>
          <ul class="terminos-list">
            <li>Ninguna herramienta de analítica, publicidad o seguimiento, ni píxeles de redes sociales.</li>
            <li>Ninguna cookie propia. La excepción es el botón de Google de las pantallas de acceso y registro (sección 07).</li>
            <li>Ningún dato de pago, porque la Plataforma es totalmente gratuita.</li>
            <li>Ni ubicación, ni contactos, ni identificadores del dispositivo.</li>
          </ul>
          <p>
            Las fuentes tipográficas se sirven desde nuestro propio sitio, así que cargar una página no contacta con ningún proveedor de fuentes.
          </p>
        </section>

        <section id="para-que" class="terminos-section">
          <div class="section-num">04</div>
          <h2>Para qué los usamos</h2>
          <ul class="terminos-list">
            <li><strong>Para gestionar tu cuenta</strong>: iniciar tu sesión, guardar tu galería, tus reseñas y tu historial del reto diario, y mostrar tus estadísticas. Es necesario para prestar el servicio en el que te registras.</li>
            <li><strong>Para recomendarte juegos</strong>: las sugerencias «Para ti» y «Más como este» se calculan en nuestro servidor a partir de los juegos de tu galería y tus notas. Para ello no se comparte nada con nadie.</li>
            <li><strong>Para mantener la Plataforma segura</strong>: limitar las peticiones repetidas y moderar las reseñas que incumplen los Términos. Es nuestro interés legítimo en proteger el servicio y a sus usuarios.</li>
          </ul>
          <p>
            Nunca vendemos tus datos, ni los usamos para publicidad, ni creamos perfiles comerciales.
          </p>
        </section>

        <section id="quien-ve" class="terminos-section">
          <div class="section-num">05</div>
          <h2>Quién puede verlos</h2>
          <ul class="terminos-list">
            <li><strong>Cualquiera, con o sin cuenta,</strong> puede abrir tu galería pública en /u/ seguido de tu apodo. Muestra tu apodo, el año en que te registraste, tus juegos con su estado y tus reseñas con sus notas y fechas. Nunca muestra tu nombre ni tu correo. Es pública por defecto y puedes ocultarla en cualquier momento desde los ajustes de la cuenta en tu perfil.</li>
            <li><strong>En la página de cada juego,</strong> tu reseña aparece con tu apodo, la nota y las fechas, también para visitantes sin cuenta y aunque ocultes tu galería. Los usuarios con sesión iniciada ven además tu nombre. Ninguno ve tus apellidos ni tu correo.</li>
            <li><strong>Vistas previas de enlaces:</strong> cuando alguien comparte la dirección de una galería pública, las aplicaciones de mensajería y las redes sociales reciben su apodo, cuántos juegos y reseñas tiene y las portadas de hasta tres juegos.</li>
            <li><strong>Los resultados del reto diario</strong> solo se muestran a los demás como totales anónimos del día: cuántas personas lo terminaron y cuántas nombraron la obra.</li>
            <li><strong>Los administradores</strong> pueden ver la lista de cuentas (nombre, apellidos, apodo, correo, fecha de registro y rol) y todas las reseñas, para poder moderar la Plataforma.</li>
            <li><strong>Nadie más</strong>, salvo los proveedores técnicos de la sección siguiente, que tratan los datos solo para que la Plataforma funcione.</li>
          </ul>
        </section>

        <section id="proveedores" class="terminos-section">
          <div class="section-num">06</div>
          <h2>Proveedores de servicios</h2>
          <p>Game Rank se apoya en unos pocos servicios externos:</p>
          <dl class="terminos-ledger">
            <div>
              <dt>Google Cloud Run</dt>
              <dd>Ejecuta el servidor de Game Rank en los Países Bajos. Como cualquier servidor web, recibe tu dirección IP con cada petición y guarda registros técnicos de corta duración.</dd>
            </div>
            <div>
              <dt>Acceso con Google</dt>
              <dd>Las pantallas de inicio de sesión y registro cargan el botón oficial desde Google, así que Google recibe tu dirección IP y datos de tu navegador al abrirlas, uses el botón o no. Si lo pulsas, Google sabe que accedes a Game Rank.</dd>
            </div>
            <div>
              <dt>TiDB Cloud</dt>
              <dd>Aloja en Fráncfort (Alemania) la base de datos con tu cuenta, tu galería, tus reseñas y tus resultados del reto. La conexión con ella va cifrada.</dd>
            </div>
            <div>
              <dt>Cloudflare Pages</dt>
              <dd>Entrega la propia web a tu navegador, por lo que también recibe tu dirección IP.</dd>
            </div>
            <div>
              <dt>RAWG y los servidores de contenido de Steam</dt>
              <dd>La información de los juegos llega de la API de RAWG a través de nuestro servidor, que nunca les envía tus datos personales. En cambio, las portadas y los tráileres se cargan directamente desde RAWG (media.rawg.io) y la red de contenido de Steam, así que esos servicios reciben tu dirección IP cuando tu navegador los pide.</dd>
            </div>
          </dl>
          <p>
            Cada uno de estos proveedores tiene su propia política de privacidad. Las imágenes y los tráileres pueden servirse desde
            fuera de la Unión Europea.
          </p>
        </section>

        <section id="navegador" class="terminos-section">
          <div class="section-num">07</div>
          <h2>Almacenamiento en tu navegador</h2>
          <p>
            Game Rank no crea cookies propias. El botón de Google de las pantallas de inicio de sesión y registro puede
            guardar cookies o datos de Google en tu navegador, según la
            <a href="https://policies.google.com/privacy?hl=es" target="_blank" rel="noopener" class="terminos-inline-link">política de privacidad de Google</a>.
            Aparte de eso, guarda unos pocos datos pequeños en el almacenamiento propio de tu navegador para que la
            Plataforma funcione como esperas. Nunca salen de tu dispositivo salvo que se indique, y puedes borrarlos
            cuando quieras desde los ajustes del navegador.
          </p>
          <dl class="terminos-ledger">
            <div>
              <dt>Token de sesión</dt>
              <dd>Mantiene tu sesión iniciada. Se envía con tus peticiones a nuestro servidor y caduca dos horas después de iniciar sesión.</dd>
            </div>
            <div>
              <dt>Tema</dt>
              <dd>Recuerda si elegiste la galería de noche o la de día.</dd>
            </div>
            <div>
              <dt>Idioma</dt>
              <dd>Recuerda el idioma que elegiste para la interfaz, en inglés o en español.</dd>
            </div>
            <div>
              <dt>Datos de corta duración</dt>
              <dd>Si ya has visto la pantalla de apertura, la lista de tráileres de la portada y los mensajes puntuales tras una acción. Se borran al cerrar la pestaña o en cuanto se muestran.</dd>
            </div>
          </dl>
          <p>
            Los datos de esta lista son estrictamente necesarios para funciones que usas, por eso no se muestra ningún aviso de consentimiento.
          </p>
        </section>

        <section id="conservacion" class="terminos-section">
          <div class="section-num">08</div>
          <h2>Cuánto tiempo los conservamos</h2>
          <p>
            Tus datos se conservan mientras exista tu cuenta. Cuando borras la cuenta desde tu
            perfil, los datos de la cuenta, la galería, las reseñas y los resultados del reto se eliminan para siempre de la base de datos
            en ese momento. Puede que queden copias en las copias de seguridad automáticas del proveedor de la base de datos durante un
            tiempo limitado, hasta que se sobrescriben.
          </p>
          <p>
            Los administradores también pueden borrar una cuenta que incumpla los Términos, con el mismo resultado.
          </p>
        </section>

        <section id="seguridad" class="terminos-section">
          <div class="section-num">09</div>
          <h2>Seguridad</h2>
          <ul class="terminos-list">
            <li>Todo el tráfico entre tu navegador, nuestro servidor y la base de datos va cifrado.</li>
            <li>Las contraseñas se guardan solo como un hash de un solo sentido.</li>
            <li>Los tokens de sesión caducan a las dos horas.</li>
            <li>Las peticiones repetidas desde la misma cuenta o dirección IP se limitan para frenar abusos. Ese recuento se guarda solo en la memoria del servidor y no se almacena.</li>
          </ul>
          <p>
            Ningún sistema es perfectamente seguro, pero solo guardamos lo necesario, lo que limita lo que podría quedar expuesto.
          </p>
        </section>

        <section id="derechos" class="terminos-section">
          <div class="section-num">10</div>
          <h2>Tus derechos</h2>
          <p>Puedes, en cualquier momento:</p>
          <ul class="terminos-list">
            <li><strong>Ver y corregir</strong> los datos de tu cuenta desde el panel de edición de tu perfil.</li>
            <li><strong>Borrar</strong> tu cuenta y todo lo vinculado a ella desde tu perfil.</li>
            <li><strong>Pedir</strong> una copia de tus datos, oponerte a cómo se usan o hacer cualquier otra solicitud a través del contacto de abajo.</li>
          </ul>
          <p>
            Si crees que tus datos se han tratado mal, también tienes derecho a reclamar ante la autoridad de
            protección de datos de tu país.
          </p>
        </section>

        <section id="contacto-privacidad" class="terminos-section">
          <div class="section-num">11</div>
          <h2>Cambios y contacto</h2>
          <p>
            Si esta política cambia, la nueva versión se publicará en esta página y la fecha de la parte superior
            mostrará la última revisión. Para cualquier pregunta o solicitud sobre tus datos:
          </p>
          <a href="https://github.com/Alan3420" target="_blank" rel="noopener noreferrer" class="terminos-contact-link">
            <i aria-hidden="true" class="pi pi-github"></i>
            github.com/Alan3420
          </a>
        </section>

        <p class="terminos-footer-note">
          Esta política se publicó el 21 de diciembre de 2026, se revisó por última vez el 22 de diciembre de 2026 y describe Game Rank tal como funciona desde esa fecha.
        </p>

      </article>
      <article v-else class="terminos-content">

        <section id="quienes" class="terminos-section">
          <div class="section-num">01</div>
          <h2>Who We Are</h2>
          <p>
            Game Rank is a free, non-commercial personal project created and run by
            Alan Novas Mateo, who is responsible for the personal data described here.
            This policy explains what data the Platform handles, why, and what you can do about it.
          </p>
          <p>
            It is written to describe how Game Rank actually works today. If something here ever stops
            being true, the policy will be updated, not the other way round.
          </p>
        </section>

        <section id="que-recogemos" class="terminos-section">
          <div class="section-num">02</div>
          <h2>What We Collect</h2>
          <p>Only what you give us when you use your account:</p>
          <ul class="terminos-list">
            <li><strong>Account details:</strong> first name, last name, your nickname and your email address.</li>
            <li><strong>Password:</strong> stored only as a one-way hash. Nobody, including us, can read it. Accounts created with Google have none.</li>
            <li><strong>If you sign in with Google:</strong> Google sends us your first name, last name, email address and your Google account identifier. We store those. We receive neither your Google password nor access to anything else in your account, and we don't store your photo.</li>
            <li><strong>Account records:</strong> your registration date, your role (user or administrator) and whether your gallery is public.</li>
            <li><strong>Your gallery:</strong> the games you add, the status you give them (pending, playing, paused, completed) and the date you added them.</li>
            <li><strong>Your reviews:</strong> the text, the score and the dates you wrote or edited them.</li>
            <li><strong>Your daily puzzle:</strong> each day's guesses, passes and result, which make up your record and streak.</li>
          </ul>
          <p>
            Browsing the catalogue without an account does not create any record about you in our database.
          </p>
        </section>

        <section id="que-no" class="terminos-section">
          <div class="section-num">03</div>
          <h2>What We Don't Collect</h2>
          <ul class="terminos-list">
            <li>No analytics, advertising or tracking tools, and no social media pixels.</li>
            <li>No cookies of our own. The exception is the Google button on the sign-in and registration screens (section 07).</li>
            <li>No payment details, because the Platform is completely free.</li>
            <li>No location, contacts or device identifiers.</li>
          </ul>
          <p>
            The fonts are served from our own site, so loading a page does not contact a font provider.
          </p>
        </section>

        <section id="para-que" class="terminos-section">
          <div class="section-num">04</div>
          <h2>Why We Use It</h2>
          <ul class="terminos-list">
            <li><strong>To run your account</strong>: signing you in, keeping your gallery, reviews and daily puzzle record, and showing your statistics. This is necessary to provide the service you sign up for.</li>
            <li><strong>To recommend games</strong>: the "For you" and "More like this" suggestions are calculated on our server from the games in your gallery and your scores. Nothing is shared with anyone to do this.</li>
            <li><strong>To keep the Platform safe</strong>: limiting repeated requests and moderating reviews that break the Terms. This is our legitimate interest in protecting the service and its users.</li>
          </ul>
          <p>
            We never sell your data, use it for advertising or build marketing profiles.
          </p>
        </section>

        <section id="quien-ve" class="terminos-section">
          <div class="section-num">05</div>
          <h2>Who Can See It</h2>
          <ul class="terminos-list">
            <li><strong>Anyone, with or without an account,</strong> can open your public gallery at /u/ followed by your nickname. It shows your nickname, the year you joined, your games with their status, and your reviews with their scores and dates. It never shows your name or your email. It is public by default, and you can hide it at any time from the account settings in your profile.</li>
            <li><strong>On each game's page,</strong> your review appears with your nickname, the score and the dates, also for visitors without an account and even if you hide your gallery. Signed-in users see your first name too. Neither sees your last name or your email.</li>
            <li><strong>Link previews:</strong> when someone shares the address of a public gallery, chat apps and social networks receive its nickname, how many games and reviews it has, and the covers of up to three games.</li>
            <li><strong>Daily puzzle results</strong> are only ever shown to others as anonymous totals for the day: how many people finished it and how many named the work.</li>
            <li><strong>Administrators</strong> can see the list of accounts (name, last name, nickname, email, registration date and role) and every review, so they can moderate the Platform.</li>
            <li><strong>Nobody else</strong>, apart from the technical providers in the next section, who handle data only to keep the Platform running.</li>
          </ul>
        </section>

        <section id="proveedores" class="terminos-section">
          <div class="section-num">06</div>
          <h2>Service Providers</h2>
          <p>Game Rank relies on a few external services:</p>
          <dl class="terminos-ledger">
            <div>
              <dt>Google Cloud Run</dt>
              <dd>Runs the Game Rank server in the Netherlands. Like any web server, it receives your IP address with each request and keeps short-lived technical logs.</dd>
            </div>
            <div>
              <dt>Google sign-in</dt>
              <dd>The sign-in and registration screens load the official button from Google, so Google receives your IP address and browser details when you open them, whether or not you use the button. If you press it, Google knows you are signing in to Game Rank.</dd>
            </div>
            <div>
              <dt>TiDB Cloud</dt>
              <dd>Hosts the database with your account, gallery, reviews and puzzle results in Frankfurt, Germany. The connection to it is encrypted.</dd>
            </div>
            <div>
              <dt>Cloudflare Pages</dt>
              <dd>Delivers the website itself to your browser, which means it also receives your IP address.</dd>
            </div>
            <div>
              <dt>RAWG and Steam's media servers</dt>
              <dd>Game information comes from the RAWG API through our server, which never sends them your personal data. Cover images and trailers, however, load directly from RAWG (media.rawg.io) and Steam's content network, so those services receive your IP address when your browser requests them.</dd>
            </div>
          </dl>
          <p>
            Each of these providers has its own privacy policy. Images and trailers may be served from
            outside the European Union.
          </p>
        </section>

        <section id="navegador" class="terminos-section">
          <div class="section-num">07</div>
          <h2>Storage in Your Browser</h2>
          <p>
            Game Rank sets no cookies of its own. The Google button on the sign-in and registration screens may store
            Google cookies or data in your browser, as described in
            <a href="https://policies.google.com/privacy?hl=en" target="_blank" rel="noopener" class="terminos-inline-link">Google's privacy policy</a>.
            Apart from that, it keeps a few small items in your browser's own storage so the
            Platform works as you expect. They never leave your device unless stated, and you can clear
            them at any time from your browser settings.
          </p>
          <dl class="terminos-ledger">
            <div>
              <dt>Session token</dt>
              <dd>Keeps you signed in. It is sent with your requests to our server and expires two hours after you sign in.</dd>
            </div>
            <div>
              <dt>Theme</dt>
              <dd>Remembers whether you chose the night or the day gallery.</dd>
            </div>
            <div>
              <dt>Language</dt>
              <dd>Remembers the language you chose for the interface, English or Spanish.</dd>
            </div>
            <div>
              <dt>Short-term items</dt>
              <dd>Whether you have already seen the opening screen, the list of trailers for the home page and one-off messages after an action. They are removed when you close the tab or once shown.</dd>
            </div>
          </dl>
          <p>
            The items in this list are strictly necessary for features you use, which is why no consent banner is shown.
          </p>
        </section>

        <section id="conservacion" class="terminos-section">
          <div class="section-num">08</div>
          <h2>How Long We Keep It</h2>
          <p>
            Your data is kept for as long as your account exists. When you delete your account from your
            profile, your account details, gallery, reviews and puzzle results are permanently deleted from the database
            straight away. Copies may survive in the database provider's automatic backups for a limited
            period until they are overwritten.
          </p>
          <p>
            Administrators may also delete an account that breaks the Terms, with the same result.
          </p>
        </section>

        <section id="seguridad" class="terminos-section">
          <div class="section-num">09</div>
          <h2>Security</h2>
          <ul class="terminos-list">
            <li>All traffic between your browser, our server and the database is encrypted.</li>
            <li>Passwords are stored only as a one-way hash.</li>
            <li>Session tokens expire after two hours.</li>
            <li>Repeated requests from the same account or IP address are limited to block abuse. That count is kept in the server's memory only and is not saved.</li>
          </ul>
          <p>
            No system is perfectly secure, but we only keep what we need, which limits what could ever be exposed.
          </p>
        </section>

        <section id="derechos" class="terminos-section">
          <div class="section-num">10</div>
          <h2>Your Rights</h2>
          <p>You can, at any time:</p>
          <ul class="terminos-list">
            <li><strong>See and correct</strong> your account details from the edit panel in your profile.</li>
            <li><strong>Delete</strong> your account and everything linked to it from your profile.</li>
            <li><strong>Ask</strong> for a copy of your data, object to how it is used or raise any other request through the contact below.</li>
          </ul>
          <p>
            If you believe your data has been mishandled, you also have the right to complain to the data
            protection authority in your country.
          </p>
        </section>

        <section id="contacto-privacidad" class="terminos-section">
          <div class="section-num">11</div>
          <h2>Changes and Contact</h2>
          <p>
            If this policy changes, the new version will be published on this page and the date at the top
            will show the latest revision. For any question or request about your data:
          </p>
          <a href="https://github.com/Alan3420" target="_blank" rel="noopener noreferrer" class="terminos-contact-link">
            <i aria-hidden="true" class="pi pi-github"></i>
            github.com/Alan3420
          </a>
        </section>

        <p class="terminos-footer-note">
          This policy was published on December 21, 2026, last revised on December 22, 2026, and describes Game Rank as it works from that date.
        </p>

      </article>
    </div>
  </div>
</template>

<script>
// Politica de privacidad: misma maqueta e indice que los terminos
import indiceLegal from './indiceLegal';

export default {
  name: 'PoliticaPrivacidad',
  mixins: [indiceLegal],

  data() {
    return {
      seccionesBase: [
        { id: 'quienes', num: '01', clave: 'quienes' },
        { id: 'que-recogemos', num: '02', clave: 'queRecogemos' },
        { id: 'que-no', num: '03', clave: 'queNo' },
        { id: 'para-que', num: '04', clave: 'paraQue' },
        { id: 'quien-ve', num: '05', clave: 'quienVe' },
        { id: 'proveedores', num: '06', clave: 'proveedores' },
        { id: 'navegador', num: '07', clave: 'navegador' },
        { id: 'conservacion', num: '08', clave: 'conservacion' },
        { id: 'seguridad', num: '09', clave: 'seguridad' },
        { id: 'derechos', num: '10', clave: 'derechos' },
        { id: 'contacto-privacidad', num: '11', clave: 'contacto' }
      ]
    };
  },

  computed: {
    // el titulo de cada seccion del indice cambia con el idioma
    secciones() {
      return this.seccionesBase.map((s) => Object.assign({ titulo: this.$t('legal.privacidad.secciones.' + s.clave) }, s));
    }
  }
};
</script>

<style scoped src="./style_terminos.css"></style>
