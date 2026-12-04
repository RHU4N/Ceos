import React, { useEffect, useRef, useState } from 'react';
import './Style.css';
import { speak } from '../../hooks/useTTS';

// Aparece ao entrar na tela (classe .visible em Style.css), sem biblioteca de animação.
// Sem IntersectionObserver, a seção já começa visível.
function useRevealOnce(amount = 0.2) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => typeof window === 'undefined' || !('IntersectionObserver' in window));
  useEffect(() => {
    if (visible || !ref.current) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: amount });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible, amount]);
  return [ref, visible];
}

const Sobre = () => {
  const [ref, visible] = useRevealOnce();
  return (
  <section
    ref={ref}
    id="sobre-nos"
    className={visible ? 'about visible' : 'about'}
    tabIndex={0}
    onMouseEnter={() => speak('Sobre nós. Conheça a equipe e a missão do Céos')}
    onFocus={() => speak('Sobre nós. Conheça a equipe e a missão do Céos')}
  >
    <h2 onMouseEnter={() => speak('Sobre Nós')} onFocus={() => speak('Sobre Nós')}>Sobre Nós</h2>
    <p onMouseEnter={() => speak('Somos um grupo de estudantes apaixonados por ciência e educação')} onFocus={() => speak('Somos um grupo de estudantes apaixonados por ciência e educação')}>
      Somos um grupo de estudantes apaixonados por ciência, tecnologia e educação, unidos pelo objetivo de facilitar o acesso ao conhecimento. No Céos, acreditamos que aprender deve ser uma experiência acessível, clara e prática para todos. Nossa missão é ajudar estudantes, professores e entusiastas das áreas de Física, Química e Matemática a encontrar e aplicar fórmulas e cálculos de maneira rápida, eficiente e descomplicada.
    </p>
    <p onMouseEnter={() => speak('Plataforma com ferramentas interativas para tornar o aprendizado mais dinâmico')} onFocus={() => speak('Plataforma com ferramentas interativas para tornar o aprendizado mais dinâmico')}>
      Desenvolvemos esta plataforma intuitiva, repleta de ferramentas interativas e conteúdos organizados, para tornar o aprendizado mais dinâmico e envolvente. Aqui, você pode resolver exercícios, revisar conceitos, aprofundar seus estudos e compartilhar experiências com outros usuários. Nosso compromisso é oferecer um ambiente confiável, atualizado e colaborativo, onde todos possam crescer juntos e alcançar seus objetivos acadêmicos.
    </p>
    <p onMouseEnter={() => speak('Explore, aprenda e simplifique seus cálculos conosco')} onFocus={() => speak('Explore, aprenda e simplifique seus cálculos conosco')}>
      Explore, aprenda e simplifique seus cálculos conosco! Estamos sempre em busca de melhorias e novas funcionalidades, porque acreditamos que juntos podemos transformar a educação em algo ainda mais acessível e inspirador.
    </p>
  </section>
  );
};

export default Sobre;
