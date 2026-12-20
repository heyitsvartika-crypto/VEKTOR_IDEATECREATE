import { Routes, Route, Navigate } from 'react-router-dom';
import * as RTooltip from '@radix-ui/react-tooltip';
import Shell, { AppProvider } from './components/Shell.jsx';
import Overview from './views/Overview.jsx';
import Transformations from './views/Transformations.jsx';
import TransformationDetail from './views/TransformationDetail.jsx';
import People from './views/People.jsx';
import Person from './views/Person.jsx';
import Decisions from './views/Decisions.jsx';
import Forecast from './views/Forecast.jsx';
import Intake from './views/Intake.jsx';
import Pipeline from './views/Pipeline.jsx';
import Agents from './views/Agents.jsx';
import Manager from './views/Manager.jsx';
import Employee from './views/Employee.jsx';
import Pitch from './views/Pitch.jsx';
import { TourProvider } from './components/Tour.jsx';

export default function App() {
  return (
    <AppProvider>
      <TourProvider>
      <RTooltip.Provider>
        <Shell>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/transformations" element={<Transformations />} />
            <Route path="/transformations/:id" element={<TransformationDetail />} />
            <Route path="/people" element={<People />} />
            <Route path="/people/:id" element={<Person />} />
            <Route path="/decisions" element={<Decisions />} />
            <Route path="/forecast" element={<Forecast />} />
            <Route path="/intake" element={<Intake />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/manager" element={<Manager />} />
            <Route path="/me" element={<Employee />} />
            <Route path="/pitch" element={<Pitch />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Shell>
      </RTooltip.Provider>
      </TourProvider>
    </AppProvider>
  );
}
