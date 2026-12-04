
import React from 'react';

function Emergency() {
  return (
    <section className="emergency-container">

      <div className="dashboard-heading">
        <h1>Emergency Information</h1>
        <p>
          Important emergency contacts and safety information
          for a safer journey.
        </p>
      </div>

      <div className="emergency-alert">
        <h2>Important Emergency Numbers - India</h2>
        <p>
          In an emergency, contact the appropriate service
          immediately.
        </p>
      </div>

      <div className="emergency-grid">

        <div className="emergency-card">
          <div className="emergency-icon">🚔</div>
          <h3>Police</h3>
          <p className="emergency-number">112</p>
          <p>For police assistance and immediate emergencies.</p>
          <a href="tel:112">Call Emergency Services</a>
        </div>

        <div className="emergency-card">
          <div className="emergency-icon">🚑</div>
          <h3>Ambulance</h3>
          <p className="emergency-number">108</p>
          <p>For medical emergencies and ambulance assistance.</p>
          <a href="tel:108">Call Ambulance</a>
        </div>

        <div className="emergency-card">
          <div className="emergency-icon">🔥</div>
          <h3>Fire Services</h3>
          <p className="emergency-number">101</p>
          <p>For fire accidents and rescue assistance.</p>
          <a href="tel:101">Call Fire Services</a>
        </div>

        <div className="emergency-card">
          <div className="emergency-icon">👩</div>
          <h3>Women Helpline</h3>
          <p className="emergency-number">181</p>
          <p>For women requiring support and assistance.</p>
          <a href="tel:181">Call Women Helpline</a>
        </div>

      </div>

      <div className="travel-safety-card">
        <h2>Travel Safety Tips</h2>

        <ul>
          <li>Keep emergency contact numbers saved on your phone.</li>
          <li>Share your travel itinerary with family or friends.</li>
          <li>Keep copies of important travel documents.</li>
          <li>Use trusted transportation services.</li>
          <li>Keep your phone charged during your journey.</li>
          <li>Be aware of your surroundings and avoid isolated areas.</li>
        </ul>
      </div>

      <div className="emergency-note">
        <strong>Important:</strong> Emergency numbers and service
        availability may vary by location. In India, 112 is the
        unified emergency response number.
      </div>

    </section>
  );
}

export default Emergency;
