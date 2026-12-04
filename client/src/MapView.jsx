
import React from 'react';

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup
} from 'react-leaflet';

// Approximate coordinates for our project destinations
const destinationCoordinates = {
  Goa: [15.4909, 73.8278],
  Manali: [32.2432, 77.1892],
  Jaipur: [26.9124, 75.7873],
  Kerala: [9.9312, 76.2673],
  Hyderabad: [17.3850, 78.4867]
};

function MapView({ destinations = [] }) {

  const mappedDestinations = destinations.filter(
    destination => destinationCoordinates[destination.name]
  );

  return (
    <div className="travel-map-container">

      <MapContainer
        center={[22.5, 79]}
        zoom={5}
        scrollWheelZoom={true}
        className="travel-map"
      >

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {mappedDestinations.map(destination => (

          <CircleMarker
            key={destination.id}
            center={destinationCoordinates[destination.name]}
            radius={10}
            pathOptions={{
              color: '#ffffff',
              weight: 3,
              fillColor: '#0f8b80',
              fillOpacity: 1
            }}
          >

            <Popup>
              <div>
                <h3>{destination.name}</h3>

                <p>{destination.country}</p>

                <strong>
                  Estimated Cost: ₹
                  {Number(destination.estimated_cost).toLocaleString('en-IN')}
                </strong>
              </div>
            </Popup>

          </CircleMarker>

        ))}

      </MapContainer>

    </div>
  );
}

export default MapView;
