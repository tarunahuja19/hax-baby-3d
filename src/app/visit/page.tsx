import SiteShell from "../SiteShell";

export default function Visit() {
  return (
    <SiteShell title="Visit Us">
      <div className="visit-row">
        <div className="hours">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/pages/opening-hours-sign.svg" alt="" width={240} height={300} />
          <div className="hours-text">
            <strong>Open daily</strong>
            <span>9am to 6pm</span>
            <span>Walk-ins welcome</span>
          </div>
        </div>
        <div className="visit-map">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/pages/visit-map.svg" alt="A little map: follow the red dotted path from the houses over the bridge to the café" width={480} height={360} />
        </div>
      </div>
      <p>
        Find us at the end of Paper Lane: look for the striped awning and a
        sleepy cat in the window. Booking helps on weekends.
      </p>
    </SiteShell>
  );
}
