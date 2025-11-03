import { useRef, useState, useCallback, useEffect } from 'react';

import Places from './components/Places.jsx';
import Modal from './components/Modal.jsx';
import DeleteConfirmation from './components/DeleteConfirmation.jsx';
import logoImg from './assets/logo.png';
import AvailablePlaces from './components/AvailablePlaces.jsx';
import { fetchUserPlaces, updateUserPlaces } from './http.js';
import ErrorPage from './components/Error.jsx';


function App() {
  const selectedPlace = useRef();
  const [userPlaces, setUserPlaces] = useState([]);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);
  const [errorUpdatingPlaces, setErrorUpdatingPlaces] = useState(null);
  const [modalIsOpen, setModalIsOpen] = useState(false);

  useEffect(() => {
    async function fetchPlaces() {
      setIsFetching(true);
      try {
        const places = await fetchUserPlaces();
        setUserPlaces(places || []);
      } catch (error) {
        setError({ message: error.message || 'Failed to fetch user places.' });
      } finally {
        setIsFetching(false);
      }
    }

    fetchPlaces();
  }, []);

  function handleStartRemovePlace(place) {
    setModalIsOpen(true);
    selectedPlace.current = place;
  }

  function handleStopRemovePlace() {
    setModalIsOpen(false);
  }

  async function handleSelectPlace(place) {
    if (!place) return;

    // avoid duplicates
    if (userPlaces && userPlaces.some((p) => p.id === place.id)) {
      return;
    }

    const newPlaces = [place, ...(userPlaces || [])];
    setUserPlaces(newPlaces);

    try {
      await updateUserPlaces(newPlaces);
    } catch (error) {
      // rollback on failure
      setUserPlaces(userPlaces);
      setErrorUpdatingPlaces(error);
    }
  }

  const handleRemovePlace = useCallback(
    async function handleRemovePlace() {
      const newPlaces = (userPlaces || []).filter(
        (place) => place.id !== selectedPlace.current.id
      );

      setUserPlaces(newPlaces);

      try {
        await updateUserPlaces(newPlaces);
      } catch (error) {
        // rollback on failure
        setUserPlaces(userPlaces);
        setErrorUpdatingPlaces(error);
      }

      setModalIsOpen(false);
    },
    [userPlaces]
  );

  function handleError() {
    setErrorUpdatingPlaces(null);
  }

  return (
    <>
      <Modal open={!!errorUpdatingPlaces} onClose={handleError}>
        {errorUpdatingPlaces && (
          <ErrorPage
            title="An error occured!"
            message={errorUpdatingPlaces.message}
            onConfirm={handleError}
            fallbackText="No places available."
          />
        )}
      </Modal>

      <Modal open={modalIsOpen} onClose={handleStopRemovePlace}>
        <DeleteConfirmation
          onCancel={handleStopRemovePlace}
          onConfirm={handleRemovePlace}
        />
      </Modal>

      <header>
        <img src={logoImg} alt="Stylized globe" />
        <h1>PlacePicker</h1>
        <p>
          Create your personal collection of places you would like to visit or
          you have visited.
        </p>
      </header>
      <main>
        {error && <ErrorPage title="An error occurred!" message={error.message} onConfirm={handleError} />}
        {!error && (
          <Places
            title="I'd like to visit ..."
            fallbackText="Select the places you would like to visit below."
            loadingText="Loading your places..."
            isLoading={isFetching}
            places={userPlaces}
            onSelectPlace={handleStartRemovePlace}
          />
        )}

        <AvailablePlaces onSelectPlace={handleSelectPlace} />
      </main>
    </>
  );
}

export default App;
