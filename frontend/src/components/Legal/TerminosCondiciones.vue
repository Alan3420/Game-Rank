<template>
  <div class="terminos-page card-world">

    <!-- Cabecera -->
    <header class="terminos-hero">
      <h1>{{ $t('legal.terminos.titulo') }}</h1>
      <p>{{ $t('legal.terminos.fecha') }}
        <router-link to="/privacidad" class="terminos-inline-link">{{ $t('legal.terminos.enlace') }}</router-link></p>
    </header>

    <div class="terminos-layout">

      <!-- TOC lateral -->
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

      <!-- Contenido -->
      <article v-if="$idioma.actual === 'es'" class="terminos-content">

        <section id="aceptacion" class="terminos-section">
          <div class="section-num">01</div>
          <h2>Aceptación de los términos</h2>
          <p>
            Al acceder a Game Rank o usarlo (en adelante, «la Plataforma»), aceptas quedar vinculado por estos
            Términos y condiciones y por nuestra
            <router-link to="/privacidad" class="terminos-inline-link">Política de privacidad</router-link>. Si no estás de acuerdo con
            alguna de estas disposiciones, no uses la Plataforma.
          </p>
          <p>
            Estos términos se aplican a todos los visitantes, a los usuarios registrados y a cualquier persona que acceda
            a los servicios que ofrece Game Rank o los use.
          </p>
        </section>

        <section id="descripcion" class="terminos-section">
          <div class="section-num">02</div>
          <h2>Descripción del servicio</h2>
          <p>
            Game Rank es una plataforma dedicada a catalogar, puntuar y descubrir videojuegos.
            Entre los servicios que ofrecemos están:
          </p>
          <ul class="terminos-list">
            <li>Exploración de un amplio catálogo de videojuegos con información detallada.</li>
            <li>Sistema de puntuaciones y reseñas hecho por la comunidad.</li>
            <li>Gestión de colecciones personales y listas de favoritos.</li>
            <li>Seguimiento del estado de cada juego (pendiente, jugando, en pausa y completado).</li>
            <li>Información sobre los próximos lanzamientos del sector.</li>
            <li>Recomendaciones personales a partir de los juegos de tu colección.</li>
            <li>Comparación frente a frente de dos juegos, páginas de estudios, editoras y creadores, y un calendario «Tal día como hoy» de lanzamientos.</li>
            <li>Un reto diario para adivinar un juego a partir de una imagen parcial.</li>
          </ul>
          <p>
            La información de los videojuegos se obtiene a través de la API de RAWG (rawg.io), un
            servicio externo sobre el que Game Rank no tiene control editorial. Nos reservamos el derecho de ampliar,
            modificar o retirar cualquiera de estos servicios en cualquier momento.
          </p>
          <p>
            En español, las descripciones de juegos, las biografías y los logros pueden ser traducciones automáticas
            hechas con <a href="https://cloud.google.com/translate" target="_blank" rel="noopener noreferrer"
              class="terminos-inline-link">Google Translate</a>.
            Google exige publicar este aviso en su versión original: «THIS SERVICE MAY CONTAIN TRANSLATIONS POWERED BY GOOGLE. GOOGLE DISCLAIMS ALL WARRANTIES RELATED TO THE TRANSLATIONS, EXPRESS OR IMPLIED, INCLUDING ANY WARRANTIES OF ACCURACY, RELIABILITY, AND ANY IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.»
          </p>
        </section>

        <section id="cuenta" class="terminos-section">
          <div class="section-num">03</div>
          <h2>Registro y cuenta de usuario</h2>
          <p>
            Para acceder a todas las funciones de Game Rank hay que crear una cuenta. Al hacerlo,
            te comprometes a:
          </p>
          <ul class="terminos-list">
            <li>Dar información veraz, completa y actualizada durante el registro.</li>
            <li>Mantener la confidencialidad de tus credenciales de acceso (correo electrónico y contraseña, o tu cuenta de Google).</li>
            <li>Avisarnos de inmediato de cualquier uso no autorizado de tu cuenta.</li>
            <li>Responder en exclusiva de todas las actividades realizadas con tu cuenta.</li>
            <li>No transferir, ceder ni compartir el acceso a tu cuenta con terceros.</li>
          </ul>
          <p>
            Game Rank se reserva el derecho de suspender o eliminar las cuentas que incumplan estos términos,
            sin previo aviso y sin obligación de reembolso alguno.
          </p>
        </section>

        <section id="uso-aceptable" class="terminos-section">
          <div class="section-num">04</div>
          <h2>Uso aceptable</h2>
          <p>
            Al usar Game Rank, te comprometes a no llevar a cabo ninguna de estas conductas:
          </p>
          <ul class="terminos-list">
            <li>Publicar contenido falso, engañoso, difamatorio, obsceno, ofensivo o que vulnere derechos de terceros.</li>
            <li>Acosar, amenazar o intimidar a otros usuarios de la Plataforma.</li>
            <li>Intentar acceder sin autorización a sistemas, cuentas o datos de la Plataforma.</li>
            <li>Usar bots, scrapers u otras herramientas automáticas para extraer contenido de Game Rank.</li>
            <li>Interferir en la integridad o el rendimiento de la Plataforma, o alterarlos.</li>
            <li>Publicar spam, publicidad no solicitada o contenido repetitivo de forma masiva.</li>
            <li>Suplantar a otra persona o entidad.</li>
            <li>Realizar cualquier actividad que infrinja la legislación aplicable.</li>
          </ul>
        </section>

        <section id="contenido-usuario" class="terminos-section">
          <div class="section-num">05</div>
          <h2>Contenido de los usuarios</h2>
          <p>
            Game Rank permite a los usuarios publicar reseñas, puntuaciones y otros contenidos (en conjunto,
            «Contenido de usuario»). Al publicar ese contenido, declaras y garantizas que:
          </p>
          <ul class="terminos-list">
            <li>Eres titular del contenido o tienes los derechos necesarios para publicarlo.</li>
            <li>El contenido no vulnera derechos de propiedad intelectual, la intimidad ni ningún otro derecho de terceros.</li>
            <li>El contenido es auténtico, refleja tu opinión personal y no ha sido inventado ni incentivado de forma artificial.</li>
          </ul>
          <p>
            Al publicar contenido en Game Rank, nos concedes una licencia no exclusiva, gratuita, mundial
            y sublicenciable para usar, reproducir, modificar, distribuir y mostrar ese contenido en el
            contexto de la Plataforma. Nos reservamos el derecho de retirar cualquier contenido que
            consideremos inapropiado o que incumpla estos términos, sin necesidad de justificarlo antes.
          </p>
        </section>

        <section id="propiedad" class="terminos-section">
          <div class="section-num">06</div>
          <h2>Propiedad intelectual y atribución del contenido</h2>
          <p>
            Todo el contenido sobre videojuegos que se muestra en Game Rank, incluidos títulos, descripciones,
            portadas, fechas de lanzamiento, géneros, plataformas y otros metadatos, lo
            proporciona íntegramente <strong>RAWG Video Games Database</strong>
            (<a href="https://rawg.io" target="_blank" rel="noopener noreferrer" class="terminos-inline-link">rawg.io</a>),
            un servicio externo de terceros.
          </p>
          <p>
            Game Rank actúa solo como plataforma para mostrar y organizar esa información.
            No generamos ni verificamos el contenido sobre videojuegos, ni respondemos de su exactitud, integridad o
            actualidad. Todos los derechos sobre esos datos pertenecen a RAWG y a los
            respectivos titulares de la propiedad intelectual (desarrolladoras y editoras de videojuegos).
          </p>
          <p>
            Los elementos propios de Game Rank (diseño de la interfaz, código fuente, logotipo y textos editoriales
            escritos por el equipo) están protegidos por la legislación de propiedad intelectual aplicable
            y no pueden reproducirse ni distribuirse sin autorización expresa.
          </p>
          <div class="terminos-attribution-note">
            <i aria-hidden="true" class="pi pi-database"></i>
            <div>
              <strong>Datos de videojuegos proporcionados por RAWG</strong>
              <span>Game Rank usa la API de RAWG para obtener información sobre videojuegos. RAWG es la titular
              de esa base de datos y su uso está sujeto a las condiciones de servicio de RAWG.</span>
            </div>
          </div>
        </section>

        <section id="privacidad" class="terminos-section">
          <div class="section-num">07</div>
          <h2>Privacidad y datos personales</h2>
          <p>
            Game Rank trata solo los datos personales necesarios para prestar el servicio: el nombre, los
            apellidos, el apodo y el correo electrónico que nos das al registrarte, y las reseñas,
            puntuaciones y la colección que creas. Qué recogemos, para qué, quién más interviene y cuánto tiempo lo
            conservamos se explica en detalle en la
            <router-link to="/privacidad" class="terminos-inline-link">Política de privacidad</router-link>,
            que forma parte de estos Términos.
          </p>
          <p>
            En resumen, nos comprometemos a:
          </p>
          <ul class="terminos-list">
            <li>No vender, alquilar ni ceder tus datos personales a terceros con fines comerciales.</li>
            <li>Aplicar medidas de seguridad técnicas y organizativas adecuadas para proteger tu información.</li>
            <li>Guardar solo los datos necesarios para prestar el servicio.</li>
            <li>Respetar tus derechos de acceso, rectificación y supresión de tus datos mediante el borrado de cuenta disponible en tu perfil.</li>
          </ul>
          <p>
            Las contraseñas se guardan como un hash de un solo sentido, así que nadie, ni siquiera nosotros, puede leerlas. Game Rank no
            guarda datos de pago, porque la Plataforma es totalmente gratuita.
          </p>
        </section>

        <section id="responsabilidad" class="terminos-section">
          <div class="section-num">08</div>
          <h2>Limitación de responsabilidad</h2>
          <p>
            Game Rank se ofrece «tal cual» y «según disponibilidad». No garantizamos que la Plataforma
            esté libre de errores o interrupciones, ni que los datos mostrados sean siempre exactos o estén actualizados.
          </p>
          <p>
            En la máxima medida permitida por la legislación aplicable, Game Rank no responderá de:
          </p>
          <ul class="terminos-list">
            <li>Pérdidas indirectas, incidentales o derivadas del uso de la Plataforma o de la imposibilidad de usarla.</li>
            <li>Inexactitudes en la información sobre videojuegos obtenida a través de servicios de terceros.</li>
            <li>El contenido publicado por otros usuarios de la Plataforma.</li>
            <li>Interrupciones temporales del servicio por mantenimiento, actualizaciones o causas de fuerza mayor.</li>
          </ul>
        </section>

        <section id="modificaciones" class="terminos-section">
          <div class="section-num">09</div>
          <h2>Cambios en el servicio y en los términos</h2>
          <p>
            Game Rank se reserva el derecho de modificar estos Términos y condiciones en cualquier momento.
            Los cambios surten efecto desde que se publican en esta página, y la fecha de la
            parte superior muestra siempre la última revisión, así que consúltala de vez en cuando.
          </p>
          <p>
            Seguir usando Game Rank después de publicarse los cambios implica aceptar los
            nuevos términos. Si no estás de acuerdo con ellos, debes dejar de usar la Plataforma
            y puedes borrar tu cuenta desde tu perfil.
          </p>
        </section>

        <section id="terminacion" class="terminos-section">
          <div class="section-num">10</div>
          <h2>Baja de la cuenta</h2>
          <p>
            Puedes borrar tu cuenta en cualquier momento desde tu perfil de usuario. Borrar
            la cuenta supone eliminar para siempre todos los datos asociados, incluidas
            las reseñas, puntuaciones, colecciones y favoritos. Esta acción no se puede deshacer.
          </p>
          <p>
            Game Rank puede suspender o cancelar tu cuenta sin previo aviso si considera que has incumplido
            estos Términos y condiciones o si tu comportamiento perjudica a la comunidad
            o al buen funcionamiento de la Plataforma.
          </p>
        </section>

        <section id="contacto" class="terminos-section">
          <div class="section-num">11</div>
          <h2>Contacto</h2>
          <p>
            Si tienes preguntas, dudas o sugerencias sobre estos Términos y condiciones,
            puedes contactar con nosotros a través del repositorio del proyecto en GitHub:
          </p>
          <a href="https://github.com/Alan3420" target="_blank" rel="noopener noreferrer" class="terminos-contact-link">
            <i aria-hidden="true" class="pi pi-github"></i>
            github.com/Alan3420
          </a>
        </section>

        <p class="terminos-footer-note">
          Estos términos se redactaron por primera vez el 15 de mayo de 2026 y se revisaron por última vez el 20 de diciembre de 2026.
          Se aplican a todos los usuarios de Game Rank desde esa fecha.
        </p>

      </article>
      <article v-else class="terminos-content">

        <section id="aceptacion" class="terminos-section">
          <div class="section-num">01</div>
          <h2>Acceptance of Terms</h2>
          <p>
            By accessing or using Game Rank (hereinafter, "the Platform"), you agree to be bound by these
            Terms and Conditions, as well as our
            <router-link to="/privacidad" class="terminos-inline-link">Privacy Policy</router-link>. If you disagree with any
            of these provisions, please do not use the Platform.
          </p>
          <p>
            These terms apply to all visitors, registered users and any person who accesses
            or uses the services offered by Game Rank.
          </p>
        </section>

        <section id="descripcion" class="terminos-section">
          <div class="section-num">02</div>
          <h2>Description of Service</h2>
          <p>
            Game Rank is a platform dedicated to cataloguing, rating and discovering video games.
            The services we offer include, among others:
          </p>
          <ul class="terminos-list">
            <li>Exploration of an extensive video game catalogue with detailed information.</li>
            <li>Community-driven scoring and review system.</li>
            <li>Management of personal collections and favorites lists.</li>
            <li>Game status tracking (pending, playing, paused and completed).</li>
            <li>Information on upcoming industry releases.</li>
            <li>Personal recommendations based on the games in your collection.</li>
            <li>Side-by-side comparison of two games, pages for studios, publishers and creators, and an "On this day" calendar of releases.</li>
            <li>A daily puzzle to guess a game from a partial image.</li>
          </ul>
          <p>
            Video game information is obtained through the RAWG API (rawg.io), an
            external service over which Game Rank has no editorial control. We reserve the right to expand,
            modify or discontinue any of these services at any time.
          </p>
          <p>
            In Spanish, game descriptions, biographies and achievements may be machine translations made with
            <a href="https://cloud.google.com/translate" target="_blank" rel="noopener noreferrer"
              class="terminos-inline-link">Google Translate</a>. THIS SERVICE MAY CONTAIN TRANSLATIONS POWERED BY GOOGLE. GOOGLE DISCLAIMS ALL WARRANTIES RELATED TO THE TRANSLATIONS, EXPRESS OR IMPLIED, INCLUDING ANY WARRANTIES OF ACCURACY, RELIABILITY, AND ANY IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
          </p>
        </section>

        <section id="cuenta" class="terminos-section">
          <div class="section-num">03</div>
          <h2>Registration and User Account</h2>
          <p>
            To access the full features of Game Rank, creating an account is required. By doing so,
            you agree to:
          </p>
          <ul class="terminos-list">
            <li>Provide truthful, complete and up-to-date information during registration.</li>
            <li>Maintain the confidentiality of your access credentials (email address and password, or your Google account).</li>
            <li>Notify us immediately of any unauthorized use of your account.</li>
            <li>Be solely responsible for all activities carried out under your account.</li>
            <li>Not transfer, assign or share access to your account with third parties.</li>
          </ul>
          <p>
            Game Rank reserves the right to suspend or delete accounts that violate these terms,
            without prior notice and without any obligation to refund.
          </p>
        </section>

        <section id="uso-aceptable" class="terminos-section">
          <div class="section-num">04</div>
          <h2>Acceptable Use</h2>
          <p>
            By using Game Rank, you agree not to engage in any of the following conduct:
          </p>
          <ul class="terminos-list">
            <li>Post false, misleading, defamatory, obscene, offensive content or content that infringes third-party rights.</li>
            <li>Harass, threaten or intimidate other users of the Platform.</li>
            <li>Attempt to gain unauthorized access to systems, accounts or data of the Platform.</li>
            <li>Use bots, scrapers or other automated tools to extract content from Game Rank.</li>
            <li>Interfere with or disrupt the integrity or performance of the Platform.</li>
            <li>Post spam, unsolicited advertising or repetitive content in bulk.</li>
            <li>Impersonate another person or entity.</li>
            <li>Carry out any activity that violates applicable law.</li>
          </ul>
        </section>

        <section id="contenido-usuario" class="terminos-section">
          <div class="section-num">05</div>
          <h2>User Content</h2>
          <p>
            Game Rank allows users to post reviews, ratings and other content (collectively,
            "User Content"). By posting such content, you represent and warrant that:
          </p>
          <ul class="terminos-list">
            <li>You own or have the necessary rights to post such content.</li>
            <li>The content does not infringe intellectual property rights, privacy or any other third-party rights.</li>
            <li>The content is authentic, reflects your personal opinion and has not been fabricated or artificially incentivized.</li>
          </ul>
          <p>
            By posting content on Game Rank, you grant us a non-exclusive, royalty-free, worldwide
            and sublicensable license to use, reproduce, modify, distribute and display such content in the
            context of the Platform. We reserve the right to remove any content we
            deem inappropriate or that violates these terms, without prior justification.
          </p>
        </section>

        <section id="propiedad" class="terminos-section">
          <div class="section-num">06</div>
          <h2>Intellectual Property and Content Attribution</h2>
          <p>
            All video game content displayed on Game Rank — including titles, descriptions,
            cover images, release dates, genres, platforms and other metadata — is
            provided entirely by <strong>RAWG Video Games Database</strong>
            (<a href="https://rawg.io" target="_blank" rel="noopener noreferrer" class="terminos-inline-link">rawg.io</a>),
            a third-party external service.
          </p>
          <p>
            Game Rank acts solely as a platform for displaying and organizing this information.
            We do not generate, verify or take responsibility for the accuracy, completeness or currency of
            video game content. All rights to such data belong to RAWG and the
            respective intellectual property holders (video game developers and publishers).
          </p>
          <p>
            Elements owned by Game Rank — interface design, source code, logo and editorial texts
            produced by the team — are protected by applicable intellectual property laws
            and may not be reproduced or distributed without express authorization.
          </p>
          <div class="terminos-attribution-note">
            <i aria-hidden="true" class="pi pi-database"></i>
            <div>
              <strong>Video game data provided by RAWG</strong>
              <span>Game Rank uses the RAWG API to obtain information about video games. RAWG is the owner
              of said database and its use is subject to RAWG's terms of service.</span>
            </div>
          </div>
        </section>

        <section id="privacidad" class="terminos-section">
          <div class="section-num">07</div>
          <h2>Privacy and Personal Data</h2>
          <p>
            Game Rank processes only the personal data needed to run the service: the first name, last
            name, nickname and email address you give us when you register, and the reviews,
            ratings and collection you create. What we collect, why, who else is involved and how long we
            keep it is explained in full in the
            <router-link to="/privacidad" class="terminos-inline-link">Privacy Policy</router-link>,
            which forms part of these Terms.
          </p>
          <p>
            In short, we commit to:
          </p>
          <ul class="terminos-list">
            <li>Not selling, renting or transferring your personal data to third parties for commercial purposes.</li>
            <li>Applying adequate technical and organizational security measures to protect your information.</li>
            <li>Storing only the data necessary to provide the service.</li>
            <li>Respecting your right of access, rectification and deletion of your data through the account deletion available in your profile.</li>
          </ul>
          <p>
            Passwords are stored as a one-way hash, so nobody, including us, can read them. Game Rank does
            not store payment information, as the Platform is completely free.
          </p>
        </section>

        <section id="responsabilidad" class="terminos-section">
          <div class="section-num">08</div>
          <h2>Limitation of Liability</h2>
          <p>
            Game Rank is provided "as is" and "as available". We do not guarantee that the Platform
            will be error-free, uninterrupted, or that the data displayed will always be accurate or up to date.
          </p>
          <p>
            To the fullest extent permitted by applicable law, Game Rank shall not be liable for:
          </p>
          <ul class="terminos-list">
            <li>Indirect, incidental or consequential losses arising from the use or inability to use the Platform.</li>
            <li>Inaccuracies in video game information obtained through third-party services.</li>
            <li>Content posted by other users of the Platform.</li>
            <li>Temporary service interruptions due to maintenance, updates or force majeure events.</li>
          </ul>
        </section>

        <section id="modificaciones" class="terminos-section">
          <div class="section-num">09</div>
          <h2>Modifications to the Service and Terms</h2>
          <p>
            Game Rank reserves the right to modify these Terms and Conditions at any time.
            Changes will take effect from the moment they are published on this page, and the date at the
            top always shows the latest revision, so please check it from time to time.
          </p>
          <p>
            Continued use of Game Rank after the publication of changes implies acceptance of the
            new terms. If you disagree with the changes, you must stop using the Platform
            and may request deletion of your account from your profile.
          </p>
        </section>

        <section id="terminacion" class="terminos-section">
          <div class="section-num">10</div>
          <h2>Account Termination</h2>
          <p>
            You may delete your account at any time from the user profile section. Deleting
            your account will result in the permanent deletion of all associated data, including
            reviews, ratings, collections and favorites. This action is irreversible.
          </p>
          <p>
            Game Rank may suspend or cancel your account without prior notice if it determines that you have violated
            these Terms and Conditions or if your behavior is harmful to the community
            or to the proper functioning of the Platform.
          </p>
        </section>

        <section id="contacto" class="terminos-section">
          <div class="section-num">11</div>
          <h2>Contact</h2>
          <p>
            If you have questions, doubts or suggestions related to these Terms and Conditions,
            you can contact us through the project repository on GitHub:
          </p>
          <a href="https://github.com/Alan3420" target="_blank" rel="noopener noreferrer" class="terminos-contact-link">
            <i aria-hidden="true" class="pi pi-github"></i>
            github.com/Alan3420
          </a>
        </section>

        <p class="terminos-footer-note">
          These terms were first drafted on May 15, 2026 and last revised on December 20, 2026.
          They apply to all Game Rank users from that date.
        </p>

      </article>
    </div>
  </div>
</template>

<script>
// Pagina estatica con los terminos y condiciones. El indice lateral sigue
// la lectura (ver indiceLegal.js)
import indiceLegal from './indiceLegal';

export default {
  name: 'TerminosCondiciones',
  mixins: [indiceLegal],

  data() {
    return {
      seccionesBase: [
        { id: 'aceptacion', num: '01', clave: 'aceptacion' },
        { id: 'descripcion', num: '02', clave: 'descripcion' },
        { id: 'cuenta', num: '03', clave: 'cuenta' },
        { id: 'uso-aceptable', num: '04', clave: 'usoAceptable' },
        { id: 'contenido-usuario', num: '05', clave: 'contenidoUsuario' },
        { id: 'propiedad', num: '06', clave: 'propiedad' },
        { id: 'privacidad', num: '07', clave: 'privacidad' },
        { id: 'responsabilidad', num: '08', clave: 'responsabilidad' },
        { id: 'modificaciones', num: '09', clave: 'modificaciones' },
        { id: 'terminacion', num: '10', clave: 'terminacion' },
        { id: 'contacto', num: '11', clave: 'contacto' }
      ]
    };
  },

  computed: {
    // el titulo de cada seccion del indice cambia con el idioma
    secciones() {
      return this.seccionesBase.map((s) => Object.assign({ titulo: this.$t('legal.terminos.secciones.' + s.clave) }, s));
    }
  }
};
</script>

<style scoped src="./style_terminos.css"></style>
