<template>
  <div class="terminos-page card-world">

    <header class="terminos-hero">
      <h1>Privacy Policy</h1>
      <p>Last updated December 21, 2026 · 11 sections · Part of our
        <router-link to="/terminos" class="terminos-inline-link">Terms and Conditions</router-link></p>
    </header>

    <div class="terminos-layout">

      <aside class="terminos-toc">
        <h2 id="toc-title" class="toc-title">Contents</h2>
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

      <article class="terminos-content">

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
            <li><strong>Password:</strong> stored only as a one-way hash. Nobody, including us, can read it.</li>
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
            <li>No cookies of any kind.</li>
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
            Game Rank uses no cookies. It keeps a few small items in your browser's own storage so the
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
              <dt>Short-term items</dt>
              <dd>Whether you have already seen the opening screen, the list of trailers for the home page and one-off messages after an action. They are removed when you close the tab or once shown.</dd>
            </div>
          </dl>
          <p>
            All of these are strictly necessary for features you use, which is why no consent banner is shown.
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
          This policy was published on December 21, 2026 and describes Game Rank as it works from that date.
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
      secciones: [
        { id: 'quienes',             num: '01', titulo: 'Who We Are' },
        { id: 'que-recogemos',       num: '02', titulo: 'What We Collect' },
        { id: 'que-no',              num: '03', titulo: "What We Don't Collect" },
        { id: 'para-que',            num: '04', titulo: 'Why We Use It' },
        { id: 'quien-ve',            num: '05', titulo: 'Who Can See It' },
        { id: 'proveedores',         num: '06', titulo: 'Service Providers' },
        { id: 'navegador',           num: '07', titulo: 'Storage in Your Browser' },
        { id: 'conservacion',        num: '08', titulo: 'How Long We Keep It' },
        { id: 'seguridad',           num: '09', titulo: 'Security' },
        { id: 'derechos',            num: '10', titulo: 'Your Rights' },
        { id: 'contacto-privacidad', num: '11', titulo: 'Changes & Contact' }
      ]
    };
  }
};
</script>

<style scoped src="./style_terminos.css"></style>
