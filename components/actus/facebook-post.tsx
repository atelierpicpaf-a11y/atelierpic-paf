'use client'

import { useRef, useState } from 'react'

/**
 * Publication Facebook chargée seulement au clic : Facebook dépose des cookies dès que son lecteur
 * s'affiche, on attend donc l'accord du visiteur (RGPD). Avant le clic : un simple encadré et un lien.
 */
export function FacebookPost({ permalink, auteur }: { permalink: string; auteur: string }) {
  const [charge, setCharge] = useState(false)
  const [largeur, setLargeur] = useState(500)
  const boite = useRef<HTMLDivElement>(null)

  function afficher() {
    const w = Math.min(500, Math.max(320, Math.floor(boite.current?.clientWidth ?? 500)))
    setLargeur(w)
    setCharge(true)
  }

  const src = `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(permalink)}&show_text=true&width=${largeur}`
  return (
    <div ref={boite} style={{ margin: '8px auto 26px', maxWidth: 500 }}>
      {charge ? (
        <iframe
          src={src}
          width={largeur}
          height={773}
          title={`Publication Facebook de ${auteur}`}
          style={{ border: 'none', overflow: 'hidden', width: '100%', maxWidth: largeur, display: 'block', margin: '0 auto', borderRadius: 14, background: '#fff' }}
          scrolling="no"
          allow="clipboard-write; encrypted-media; picture-in-picture; web-share"
          loading="lazy"
        />
      ) : (
        <div style={{ background: '#fff', border: '2px solid var(--rose)', borderRadius: 18, padding: '18px 20px', textAlign: 'center' }}>
          <p className="h-fredoka" style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 600, color: 'var(--framboise)' }}>La publication de la {auteur.replace(/^Médiathèque/, 'médiathèque')}</p>
          <p style={{ margin: '0 0 14px', fontSize: 14, opacity: 0.75 }}>Affichée depuis Facebook : en cliquant, vous acceptez les cookies de Facebook.</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" onClick={afficher} className="cta-pill" style={{ padding: '11px 20px', fontSize: 15 }}>Afficher la publication</button>
            <a href={permalink} target="_blank" rel="noopener" className="cta-ghost" style={{ padding: '11px 20px', fontSize: 15 }}>Voir sur Facebook</a>
          </div>
        </div>
      )}
    </div>
  )
}
