import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import EntryModal from './EntryModal';
import { useAuth } from '@/context/AuthContext';
import * as mockData from '@/lib/mockData';

// Mock the AuthContext hook
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// Mock the data functions, but keep actual variables intact
jest.mock('@/lib/mockData', () => ({
  ...jest.requireActual('@/lib/mockData'),
  addEntry: jest.fn(),
  updateEntry: jest.fn(),
  deleteEntry: jest.fn(),
}));

describe('EntryModal', () => {
  const mockOnClose = jest.fn();
  const mockOnSaved = jest.fn();
  const testDate = '2026-03-11';
  const mockUser = { id: 'user-1', name: 'Test User', email: 'test@example.com', password: '123' };

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    
    // Mock the global confirm behavior for deletion (simulate clicking 'OK')
    window.confirm = jest.fn().mockImplementation(() => true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renderiza correctamente el formulario para un NUEVO registro', () => {
    render(
      <EntryModal date={testDate} onClose={mockOnClose} onSaved={mockOnSaved} />
    );

    expect(screen.getByText('Nuevo Registro')).toBeInTheDocument();
    expect(screen.getByDisplayValue(testDate)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agregar' })).toBeInTheDocument();
  });

  it('renderiza correctamente el formulario para EDITAR un registro existente', () => {
    const mockEntry = {
      id: 'entry-1',
      userId: 'user-1',
      date: testDate,
      category: 'Desarrollo',
      hours: 4,
      description: 'Testing modulo principal',
    };

    render(
      <EntryModal date={testDate} entry={mockEntry} onClose={mockOnClose} onSaved={mockOnSaved} />
    );

    expect(screen.getByText('Editar Registro')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Testing modulo principal')).toBeInTheDocument();
    expect(screen.getByDisplayValue('4')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
  });

  it('cierra el modal cuando se llama al botón de cancelar', () => {
    render(
      <EntryModal date={testDate} onClose={mockOnClose} onSaved={mockOnSaved} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('llama a addEntry con los datos correctos al enviar un NUEVO registro', () => {
    render(
      <EntryModal date={testDate} onClose={mockOnClose} onSaved={mockOnSaved} />
    );

    // Obtener los inputs por su etiqueta de texto asociado (o de otra manera)
    // En el DOM, label y input están asociados visualmente o jerarquicamente, pero sin htmlFor o roles directos podemos usar placeholders, types o valores.
    const hoursInput = screen.getByDisplayValue('1'); // Valor inicial es 1
    const descInput = screen.getByPlaceholderText('¿Qué estuviste haciendo?');
    const submitButton = screen.getByRole('button', { name: 'Agregar' });

    fireEvent.change(hoursInput, { target: { value: '2.5' } });
    fireEvent.change(descInput, { target: { value: 'Code review' } });

    fireEvent.click(submitButton);

    expect(mockData.addEntry).toHaveBeenCalledWith({
      userId: mockUser.id,
      date: testDate,
      category: 'Desarrollo', // default
      hours: 2.5,
      description: 'Code review',
    });
    expect(mockOnSaved).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('llama a updateEntry con los datos correctos al editar un registro', () => {
    const mockEntry = {
      id: 'entry-1',
      userId: 'user-1',
      date: testDate,
      category: 'Desarrollo',
      hours: 4,
      description: 'Test description',
    };

    render(
      <EntryModal date={testDate} entry={mockEntry} onClose={mockOnClose} onSaved={mockOnSaved} />
    );

    const hoursInput = screen.getByDisplayValue('4');
    const submitButton = screen.getByRole('button', { name: 'Guardar' });

    fireEvent.change(hoursInput, { target: { value: '5' } });
    fireEvent.click(submitButton);

    expect(mockData.updateEntry).toHaveBeenCalledWith(mockEntry.id, {
      category: 'Desarrollo',
      hours: 5,
      description: 'Test description',
    });
    expect(mockOnSaved).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('llama a deleteEntry cuando se clickea el botón eliminar y se confirma', () => {
    const mockEntry = {
      id: 'entry-1',
      userId: 'user-1',
      date: testDate,
      category: 'Desarrollo',
      hours: 4,
      description: 'Test description',
    };

    render(
      <EntryModal date={testDate} entry={mockEntry} onClose={mockOnClose} onSaved={mockOnSaved} />
    );

    const deleteButton = screen.getByRole('button', { name: 'Eliminar' });
    fireEvent.click(deleteButton);

    expect(window.confirm).toHaveBeenCalled();
    expect(mockData.deleteEntry).toHaveBeenCalledWith(mockEntry.id);
    expect(mockOnSaved).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalled();
  });
});
