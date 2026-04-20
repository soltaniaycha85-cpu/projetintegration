// dashboard/dashboard.component.ts
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth-backend.service';
import { EventBackendService, Event, CreateEventRequest } from '../services/event-backend.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  currentUser: any;
  events: Event[] = [];
  availableEvents: Event[] = [];
  myEvents: Event[] = [];
  favoriteEvents: Event[] = [];
  registeredEvents = 0;
  upcomingEvents = 0;
  upcomingEventsParticipant = 0;
  totalAttendees = 0;
  showCreateEventModal = false;
  eventForm!: FormGroup;
  today: string;
  activeTab: string = 'available';

  authService: AuthService; // Public pour le template

  constructor(
    private router: Router,
    private fb: FormBuilder,
    authService: AuthService,
    private eventBackendService: EventBackendService
  ) {
    this.authService = authService;
    this.today = new Date().toISOString().split('T')[0];
  }

  // Helper pour obtenir le nom de l'utilisateur
  get userName(): string {
    if (!this.currentUser) return '';
    return `${this.currentUser.firstname || ''} ${this.currentUser.lastname || ''}`.trim() || this.currentUser.email || '';
  }

  // Helper pour obtenir le rôle formaté
  get userRole(): string {
    if (!this.currentUser) return '';
    if (this.authService.isAdmin) return 'Admin';
    if (this.authService.isOrganisateur) return 'Organisateur';
    if (this.authService.isParticipant) return 'Participant';
    return 'Utilisateur';
  }

  ngOnInit(): void {
    this.currentUser = this.authService.currentUser;
    
    console.log('=== Dashboard Init ===');
    console.log('Current user:', this.currentUser);
    console.log('Is organisateur:', this.authService.isOrganisateur);
    console.log('Is participant:', this.authService.isParticipant);
    
    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }
    
    if (this.authService.isAdmin) {
      this.router.navigate(['/admin']);
      return;
    }

    this.eventForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      date: ['', Validators.required],
      location: ['', Validators.required],
      capacity: ['', [Validators.required, Validators.min(1)]]
    });

    this.loadEvents();
    this.calculateStats();
  }

  // dashboard.component.ts - Modifiez la méthode loadEvents
loadEvents(): void {
  console.log('=== Loading Events from Backend ===');
  console.log('Current user:', this.authService.currentUser);
  console.log('Is authenticated:', this.authService.isAuthenticated);
  console.log('User role check - Organisateur:', this.authService.isOrganisateur);
  console.log('User role check - Participant:', this.authService.isParticipant);
  console.log('Token:', this.authService.token);
  
  if (this.authService.isOrganisateur) {
    console.log('Loading events for organisateur');
    // L'organisateur voit tous ses événements depuis le backend
    console.log('Calling getMyEvents()...');
    this.eventBackendService.getMyEvents().subscribe({
      next: (events) => {
        console.log('Events loaded for organisateur:', events);
        this.events = events;
        this.calculateOrganisateurStats();
      },
      error: (error) => {
        console.error('Error loading organisateur events:', error);
        console.error('Error details:', error.status, error.error);
        // Fallback vers localStorage
        this.loadEventsFromLocalStorage();
      }
    });
  } else if (this.authService.isParticipant) {
    console.log('Loading events for participant');
    // Le participant voit les événements approuvés depuis le backend
    console.log('Calling getApprovedEvents()...');
    this.eventBackendService.getApprovedEvents().subscribe({
      next: (events) => {
        console.log('Events loaded for participant:', events);
        this.availableEvents = events;
        // Pour l'instant, on garde la logique localStorage pour les inscriptions
        this.loadRegistrationsFromLocalStorage();
      },
      error: (error) => {
        console.error('Error loading participant events:', error);
        console.error('Error details:', error.status, error.error);
        // Fallback vers localStorage
        this.loadEventsFromLocalStorage();
      }
    });
  } else {
    console.log('Unknown user role, showing empty dashboard');
  }
}

// Fallback pour localStorage
loadEventsFromLocalStorage(): void {
  const allEvents = JSON.parse(localStorage.getItem('events') || '[]');
  
  if (this.authService.isOrganisateur) {
    this.events = allEvents.filter((event: any) => event.organisateurId === this.currentUser.id);
    this.calculateOrganisateurStats();
  } else if (this.authService.isParticipant) {
    const approvedEvents = allEvents.filter((event: any) => event.approvalStatus === 'approved');
    this.availableEvents = approvedEvents;
    this.loadRegistrationsFromLocalStorage();
  }
}

loadRegistrationsFromLocalStorage(): void {
  const registrations = JSON.parse(localStorage.getItem('registrations') || '[]');
  const myEventIds = registrations
    .filter((reg: any) => reg.userId === this.currentUser.id)
    .map((reg: any) => reg.eventId);
  this.myEvents = this.availableEvents.filter((event: any) => myEventIds.includes(event.id));
  this.registeredEvents = this.myEvents.length;
  this.upcomingEventsParticipant = this.myEvents.filter((event: any) => event.status === 'upcoming').length;
  this.loadFavorites();
}

  calculateOrganisateurStats(): void {
    this.upcomingEvents = this.events.filter((event: any) => event.status === 'upcoming').length;
    this.totalAttendees = this.events.reduce((sum, event) => sum + (event.attendees || 0), 0);
  }

  calculateStats(): void {
    if (this.authService.isOrganisateur) {
      this.calculateOrganisateurStats();
    }
  }

  createEvent(): void {
    if (this.eventForm.invalid) return;

    const eventData: CreateEventRequest = {
      title: this.eventForm.value.title,
      description: this.eventForm.value.description,
      date: this.eventForm.value.date,
      location: this.eventForm.value.location,
      capacity: this.eventForm.value.capacity
    };

    console.log('Creating event with data:', eventData);

    this.eventBackendService.createEvent(eventData).subscribe({
      next: (createdEvent) => {
        console.log('Event created successfully:', createdEvent);
        this.eventForm.reset();
        this.showCreateEventModal = false;
        this.loadEvents(); // Recharger les événements depuis le backend
        alert('Événement créé avec succès ! Il est en attente d\'approbation.');
      },
      error: (error) => {
        console.error('Error creating event:', error);
        alert('Erreur lors de la création de l\'événement: ' + error.message);
      }
    });
  }

  editEvent(event: any): void {
    this.eventForm.patchValue(event);
    this.showCreateEventModal = true;
  }

  deleteEvent(eventId: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet événement ?')) {
      let allEvents = JSON.parse(localStorage.getItem('events') || '[]');
      allEvents = allEvents.filter((event: any) => event.id !== eventId);
      localStorage.setItem('events', JSON.stringify(allEvents));
      
      const registrations = JSON.parse(localStorage.getItem('registrations') || '[]');
      const updatedRegistrations = registrations.filter((reg: any) => reg.eventId !== eventId);
      localStorage.setItem('registrations', JSON.stringify(updatedRegistrations));
      
      this.loadEvents();
      this.calculateStats();
    }
  }

  viewAttendees(event: any): void {
    const registrations = JSON.parse(localStorage.getItem('registrations') || '[]');
    const attendees = registrations
      .filter((reg: any) => reg.eventId === event.id)
      .map((reg: any) => reg.userName);
    
    alert(`Participants pour ${event.title}:\n\n${attendees.length > 0 ? attendees.join('\n') : 'Aucun participant pour le moment'}`);
  }

  joinEvent(event: any): void {
    if (event.attendees >= event.capacity) {
      alert('Cet événement est complet !');
      return;
    }

    const registrations = JSON.parse(localStorage.getItem('registrations') || '[]');
    const alreadyRegistered = registrations.some(
      (reg: any) => reg.userId === this.currentUser.id && reg.eventId === event.id
    );

    if (alreadyRegistered) {
      alert('Vous êtes déjà inscrit à cet événement !');
      return;
    }

    registrations.push({
      userId: this.currentUser.id,
      userName: this.currentUser.name,
      eventId: event.id,
      eventTitle: event.title,
      registeredAt: new Date()
    });

    localStorage.setItem('registrations', JSON.stringify(registrations));

    let allEvents = JSON.parse(localStorage.getItem('events') || '[]');
    const eventIndex = allEvents.findIndex((e: any) => e.id === event.id);
    if (eventIndex !== -1) {
      allEvents[eventIndex].attendees = (allEvents[eventIndex].attendees || 0) + 1;
      localStorage.setItem('events', JSON.stringify(allEvents));
    }

    this.loadEvents();
    alert('Inscription réussie !');
  }

  cancelEvent(eventId: number): void {
    if (confirm('Êtes-vous sûr de vouloir annuler votre inscription ?')) {
      let registrations = JSON.parse(localStorage.getItem('registrations') || '[]');
      registrations = registrations.filter(
        (reg: any) => !(reg.userId === this.currentUser.id && reg.eventId === eventId)
      );
      localStorage.setItem('registrations', JSON.stringify(registrations));

      let allEvents = JSON.parse(localStorage.getItem('events') || '[]');
      const eventIndex = allEvents.findIndex((e: any) => e.id === eventId);
      if (eventIndex !== -1 && allEvents[eventIndex].attendees > 0) {
        allEvents[eventIndex].attendees -= 1;
        localStorage.setItem('events', JSON.stringify(allEvents));
      }

      this.loadEvents();
      alert('Inscription annulée avec succès !');
    }
  }

  isRegistered(eventId: number): boolean {
    const registrations = JSON.parse(localStorage.getItem('registrations') || '[]');
    return registrations.some(
      (reg: any) => reg.userId === this.currentUser.id && reg.eventId === eventId
    );
  }

  // Favorites management
  loadFavorites(): void {
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    const userFavorites = favorites.filter((fav: any) => fav.userId === this.currentUser.id);
    const favoriteEventIds = userFavorites.map((fav: any) => fav.eventId);
    this.favoriteEvents = this.availableEvents.filter((event: any) => favoriteEventIds.includes(event.id));
  }

  
  toggleFavorite(event: any): void {
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    const existingFavorite = favorites.find(
      (fav: any) => fav.userId === this.currentUser.id && fav.eventId === event.id
    );

    if (existingFavorite) {
      // Remove from favorites
      const updatedFavorites = favorites.filter(
        (fav: any) => !(fav.userId === this.currentUser.id && fav.eventId === event.id)
      );
      localStorage.setItem('favorites', JSON.stringify(updatedFavorites));
      alert('❌ Événement retiré des favoris');
    } else {
      // Add to favorites
      favorites.push({
        userId: this.currentUser.id,
        eventId: event.id,
        addedAt: new Date()
      });
      localStorage.setItem('favorites', JSON.stringify(favorites));
      alert('❤️ Événement ajouté aux favoris');
    }

    this.loadFavorites();
  }

  isFavorite(eventId: number): boolean {
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    return favorites.some(
      (fav: any) => fav.userId === this.currentUser.id && fav.eventId === eventId
    );
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}