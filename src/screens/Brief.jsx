import { brief } from '../data.js';
import { Hero, Header } from '../ui.jsx';

export function Brief({ back, go }) {
  return (
    <div className="screen">
      <Header title="The Brief" onBack={back} />
      <Hero className="short"><h3 className="heroLine">Explore. Solve.<br /><em>Make an impact.</em></h3></Hero>
      <div className="sheet up">
        <h3 className="pageTitle">{brief.title}</h3>
        <p>{brief.text}</p>
        <button className="btn" onClick={() => go('submit')}>Submit your project</button>
        <h3 className="pageTitle">Need a spark?</h3>
        <p className="credit">{brief.sparkNote}</p>
        {brief.ideas.map((c) => (
          <div key={c.title} className="chRow">
            <img className="thumb" src={c.img} alt="" loading="lazy" />
            <div className="grow"><b>{c.title}</b><p>{c.body}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}
