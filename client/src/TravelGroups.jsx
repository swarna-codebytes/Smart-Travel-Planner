
import React, { useEffect, useState } from 'react';

function TravelGroups({ token, trips }) {
  const [groups, setGroups] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [selectedTrip, setSelectedTrip] = useState('');
  const [members, setMembers] = useState({});
  const [memberEmails, setMemberEmails] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = 'http://localhost:5000/api/travel-groups';

  const fetchGroups = async () => {
    try {
      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setGroups(data.groups || []);
      } else {
        setMessage(data.message || 'Unable to load groups.');
      }
    } catch (error) {
      setMessage('Unable to connect to the server.');
    }
  };

  useEffect(() => {
    if (token) {
      fetchGroups();
    }
  }, [token]);

  const handleCreateGroup = async (e) => {
    e.preventDefault();

    if (!groupName.trim() || !selectedTrip) {
      setMessage('Please enter a group name and select a trip.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          trip_id: Number(selectedTrip),
          group_name: groupName
        })
      });

      const data = await response.json();

      if (response.ok) {
        setMessage('Travel group created successfully!');
        setGroupName('');
        setSelectedTrip('');
        await fetchGroups();
      } else {
        setMessage(data.message || 'Unable to create group.');
      }
    } catch (error) {
      setMessage('Unable to connect to the server.');
    }

    setLoading(false);
  };

  const fetchMembers = async (groupId) => {
    try {
      const response = await fetch(`${API_URL}/${groupId}/members`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setMembers((previous) => ({
          ...previous,
          [groupId]: data.members || []
        }));
      } else {
        setMessage(data.message || 'Unable to load members.');
      }
    } catch (error) {
      setMessage('Unable to connect to the server.');
    }
  };

  const handleAddMember = async (groupId) => {
    const email = memberEmails[groupId]?.trim();

    if (!email) {
      setMessage('Please enter the member email address.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${groupId}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (response.ok) {
        setMessage('Group member added successfully!');

        setMemberEmails((previous) => ({
          ...previous,
          [groupId]: ''
        }));

        await fetchMembers(groupId);
        await fetchGroups();
      } else {
        setMessage(data.message || 'Unable to add member.');
      }
    } catch (error) {
      setMessage('Unable to connect to the server.');
    }
  };

  return (
    <section className="travel-groups-container">

      <div className="dashboard-heading">
        <h1>Travel Group Planner</h1>
        <p>Create travel groups and invite your friends to join your trips.</p>
      </div>

      {message && (
        <p className="group-message">{message}</p>
      )}

      <div className="group-form-card">
        <h2>Create a New Travel Group</h2>

        <form onSubmit={handleCreateGroup}>

          <label>Group Name</label>

          <input
            type="text"
            placeholder="Example: Hyderabad Friends Trip"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            required
          />

          <label>Select Your Trip</label>

          <select
            value={selectedTrip}
            onChange={(e) => setSelectedTrip(e.target.value)}
            required
          >
            <option value="">Choose a trip</option>

            {trips.map((trip) => (
              <option key={trip.id} value={trip.id}>
                {trip.trip_name} - {trip.destination_name}
              </option>
            ))}
          </select>

          <button type="submit" disabled={loading}>
            {loading ? 'Creating...' : 'Create Travel Group'}
          </button>

        </form>
      </div>

      <div className="existing-groups-section">
        <h2>My Travel Groups</h2>

        {groups.length === 0 ? (
          <p>No travel groups found. Create your first group!</p>
        ) : (

          <div className="groups-grid">

            {groups.map((group) => (

              <div className="group-card" key={group.id}>

                <h3>{group.group_name}</h3>

                <p>
                  <strong>Trip:</strong> {group.trip_name}
                </p>

                <p>
                  <strong>Members:</strong> {group.total_members}
                </p>

                <button
                  type="button"
                  onClick={() => fetchMembers(group.id)}
                >
                  View Members
                </button>

                {members[group.id] && (

                  <div className="group-members-list">

                    <h4>Group Members</h4>

                    {members[group.id].map((member) => (
                      <div className="group-member" key={member.id}>
                        <p><strong>{member.name}</strong></p>
                        <p>{member.email}</p>
                        <span>{member.role}</span>
                      </div>
                    ))}

                  </div>

                )}

                <div className="add-member-form">

                  <h4>Add a Member</h4>

                  <input
                    type="email"
                    placeholder="Enter registered email"
                    value={memberEmails[group.id] || ''}
                    onChange={(e) =>
                      setMemberEmails((previous) => ({
                        ...previous,
                        [group.id]: e.target.value
                      }))
                    }
                  />

                  <button
                    type="button"
                    onClick={() => handleAddMember(group.id)}
                  >
                    Add Member
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

    </section>
  );
}

export default TravelGroups;
