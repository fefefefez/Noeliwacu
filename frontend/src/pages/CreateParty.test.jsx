import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import CreateParty from './CreateParty';
import { createParty } from '../services/api';

jest.mock('../services/api');
jest.mock('react-dom/test-utils', () => ({ ...jest.requireActual('react-dom/test-utils'), act: jest.requireActual('react').act }));

test('la création sans familles masque les champs et envoie le mode explicite', async () => {
    createParty.mockResolvedValue({ success: false, message: 'Test' });
    render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><CreateParty /></MemoryRouter>);
    const toggle = screen.getByRole('checkbox', { name: /Activer la gestion par familles/ });
    expect(toggle).toBeChecked();
    expect(screen.getAllByPlaceholderText(/Famille \d/)).toHaveLength(2);
    fireEvent.click(toggle);
    expect(screen.queryByPlaceholderText(/Famille 1/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('Noël 2025'), { target: { value: 'Amis' } });
    fireEvent.change(screen.getByPlaceholderText('1234'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: /Créer la Fête/ }));
    await screen.findByText('Test');
    expect(createParty).toHaveBeenCalledWith(expect.objectContaining({ familiesEnabled: false, families: [] }));
});
