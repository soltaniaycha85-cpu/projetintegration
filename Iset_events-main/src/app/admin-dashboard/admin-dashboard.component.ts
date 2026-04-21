import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth-backend.service';
import { UserBackendService, User } from '../services/user-backend.service';
import { EventBackendService, Event } from '../services/event-backend.service';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  currentUser: any;
  activeTab: string = 'users';
  
  // Statistiques
  totalUsers = 0;
  totalRegistrations = 0;
  organisateursCount = 0;
  participantsCount = 0;
  
  // Listes
  users: any[] = [];
  events: any[] = [];
  registrations: any[] = [];
  
  // Filtres
  searchUser = '';
  searchEvent = '';
  
  // Modals
  showEditUserModal = false;
  showEventDetailsModal = false;
  showCreateUserModal = false;
  selectedEvent: any = null;
  eventAttendees: any[] = [];
  editUserForm!: FormGroup;
  createUserForm!: FormGroup;
  selectedUser: any = null;
  
  // Statistiques
  monthlyStats: any[] = [];
  recentActivities: any[] = [];
  organisateurPercentage = 0;
  participantPercentage = 0;
  
  // Événements
  totalEvents = 0;
  pendingEventsCount = 0;
  upcomingEventsCount = 0;
  completedEventsCount = 0;
  topEvents: any[] = [];
  registrationRate = 0;
  
  // Gestion des événements en attente
  pendingEvents: any[] = [];
  showApprovalModal = false;
  rejectionReason = '';
  selectedEventForApproval: any = null;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private authService: AuthService,
    private userBackendService: UserBackendService,
    private eventBackendService: EventBackendService,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.currentUser;
    
    console.log('=== Admin Dashboard Init ===');
    console.log('Current user:', this.currentUser);
    console.log('Is admin:', this.authService.isAdmin);
    
    // Vérifier si l'utilisateur est admin
    if (!this.currentUser || !this.authService.isAdmin) {
      alert('Accès non autorisé! Réservé à l\'administrateur.');
      this.router.navigate(['/login']);
      return;
    }

    this.editUserForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required],
      role: ['', Validators.required]
    });

    this.createUserForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      phone: ['', Validators.required],
      role: ['', Validators.required]
    });

    this.loadData();
    this.calculateStats();
    this.generateMonthlyStats();
    this.generateRecentActivities();
  }

  loadData(): void {
    console.log('=== Loading data from backend ===');
    
    // Charger les utilisateurs depuis le backend
    this.userBackendService.getAllUsers().subscribe({
      next: (users) => {
        console.log('=== USERS LOADED FROM BACKEND ===');
        console.log('Raw users:', users);
        console.log('Users length:', users.length);
        
        this.users = users.map((user, index) => {
          console.log(`=== Processing user ${index} ===`);
          console.log('User ID:', user.id);
          console.log('User email:', user.email);
          console.log('User roles:', user.roles);
          console.log('Type of roles:', typeof user.roles);
          console.log('Is array?', Array.isArray(user.roles));
          console.log('Has ADMIN?', user.roles && user.roles.includes('ADMIN'));
          console.log('Has ORGANISATEUR?', user.roles && user.roles.includes('ORGANISATEUR'));
          
          const mappedUser = {
            id: user.id,
            name: user.firstname + ' ' + user.lastname,
            email: user.email,
            phone: user.phone,
            role: user.roles.includes('ADMIN') ? 'admin' : 
                  user.roles.includes('ORGANISATEUR') ? 'organisateur' : 'participant',
            createdAt: user.createdAt
          };
          
          console.log('Mapped user:', mappedUser);
          return mappedUser;
        });
        
        console.log('=== FINAL USERS ARRAY ===');
        console.log('Final users:', this.users);
        console.log('Final users length:', this.users.length);
        
        this.totalUsers = this.users.length;
        this.organisateursCount = this.users.filter(u => u.role === 'organisateur').length;
        this.participantsCount = this.users.filter(u => u.role === 'participant').length;
        
        // Forcer la détection de changement
        this.cd.detectChanges();
        
        this.organisateurPercentage = this.totalUsers > 0 
          ? Math.round((this.organisateursCount / this.totalUsers) * 100) 
          : 0;
        this.participantPercentage = this.totalUsers > 0 
          ? Math.round((this.participantsCount / this.totalUsers) * 100) 
          : 0;
          
        console.log('Processed users:', this.users);
        
        // Charger les événements depuis le backend
        this.eventBackendService.getAllEvents().subscribe({
          next: (events: Event[]) => {
            console.log('Events loaded from backend:', events);
            this.events = events;
            this.totalEvents = events.length;
            this.pendingEventsCount = events.filter((e: Event) => e.approvalStatus === 'PENDING').length;
            this.upcomingEventsCount = events.filter((e: Event) => e.status === 'UPCOMING').length;
            this.completedEventsCount = events.filter((e: Event) => e.status === 'COMPLETED').length;
            
            const totalCapacity = events.reduce((sum: number, e: Event) => sum + e.capacity, 0);
            this.registrationRate = totalCapacity > 0 
              ? Math.round((this.totalRegistrations / totalCapacity) * 100) 
              : 0;
            
            this.topEvents = [...events]
              .sort((a: Event, b: Event) => b.attendees - a.attendees)
              .slice(0, 5);
          },
          error: (error: any) => {
            console.error('Error loading events:', error);
          }
        });
      },
      error: (error) => {
        console.error('Error loading users:', error);
        // En cas d'erreur, charger depuis localStorage pour le debug
        console.log('Fallback: loading from localStorage');
        this.users = JSON.parse(localStorage.getItem('users') || '[]');
        this.totalUsers = this.users.length;
        this.organisateursCount = this.users.filter(u => u.role === 'organisateur').length;
        this.participantsCount = this.users.filter(u => u.role === 'participant').length;
        
        this.organisateurPercentage = this.totalUsers > 0 
          ? Math.round((this.organisateursCount / this.totalUsers) * 100) 
          : 0;
        this.participantPercentage = this.totalUsers > 0 
          ? Math.round((this.participantsCount / this.totalUsers) * 100) 
          : 0;
      }
    });
    
    // Pour l'instant, gardons les events et registrations en localStorage
    // (on pourra les migrer plus tard)
    this.events = JSON.parse(localStorage.getItem('events') || '[]');
    this.registrations = JSON.parse(localStorage.getItem('registrations') || '[]');
    
    // Filtrer les événements en attente
    this.pendingEvents = this.events.filter(e => e.approvalStatus === 'pending');
    
    this.totalEvents = this.events.length;
    this.totalRegistrations = this.registrations.length;
    
    this.upcomingEventsCount = this.events.filter(e => e.status === 'upcoming').length;
    this.completedEventsCount = this.events.filter(e => e.status === 'completed').length;
    
    const totalCapacity = this.events.reduce((sum, e) => sum + e.capacity, 0);
    this.registrationRate = totalCapacity > 0 
      ? Math.round((this.totalRegistrations / totalCapacity) * 100) 
      : 0;
    
    this.topEvents = [...this.events]
      .sort((a, b) => b.attendees - a.attendees)
      .slice(0, 5);
  }

  calculateStats(): void {
    // Statistiques supplémentaires
  }

  generateMonthlyStats(): void {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const currentMonth = new Date().getMonth();
    
    this.monthlyStats = [];
    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      const registrationsCount = this.registrations.filter(reg => {
        const regDate = new Date(reg.registeredAt);
        return regDate.getMonth() === monthIndex;
      }).length;
      
      const maxRegistrations = Math.max(...this.monthlyStats.map(s => s.count), registrationsCount, 1);
      const percentage = (registrationsCount / maxRegistrations) * 100;
      
      this.monthlyStats.push({
        month: months[monthIndex],
        count: registrationsCount,
        percentage: percentage
      });
    }
  }

  generateRecentActivities(): void {
  const activities: Array<{icon: string, text: string, time: string}> = [];
  
  this.registrations.slice(-5).reverse().forEach(reg => {
    activities.push({
      icon: '✅',
      text: `${reg.userName} s'est inscrit à "${reg.eventTitle}"`,
      time: this.getTimeAgo(new Date(reg.registeredAt))
    });
  });
  
  this.events.slice(-3).reverse().forEach(event => {
    activities.push({
      icon: '📅',
      text: `Nouvel événement créé: "${event.title}" par ${event.organisateurName}`,
      time: this.getTimeAgo(new Date(event.createdAt))
    });
  });
  
  this.users.slice(-3).reverse().forEach(user => {
    activities.push({
      icon: '👤',
      text: `Nouvel utilisateur inscrit: ${user.name} (${user.role === 'organisateur' ? 'Organisateur' : 'Participant'})`,
      time: this.getTimeAgo(new Date(user.createdAt))
    });
  });
  
  this.recentActivities = activities.sort((a, b) => {
    if (a.time === 'À l\'instant') return -1;
    if (b.time === 'À l\'instant') return 1;
    return 0;
  }).slice(0, 10);
}

  getTimeAgo(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `il y a ${diffMins} min`;
    if (diffHours < 24) return `il y a ${diffHours} h`;
    if (diffDays === 1) return 'hier';
    return `il y a ${diffDays} jours`;
  }

  get filteredUsers() {
    console.log('=== FILTERED USERS GETTER ===');
    console.log('this.users:', this.users);
    console.log('this.users length:', this.users.length);
    console.log('searchUser:', this.searchUser);
    
    const filtered = this.users.filter(user =>
      user.name.toLowerCase().includes(this.searchUser.toLowerCase()) ||
      user.email.toLowerCase().includes(this.searchUser.toLowerCase())
    );
    
    console.log('filtered users:', filtered);
    console.log('filtered users length:', filtered.length);
    
    return filtered;
  }

  get filteredEvents() {
    return this.events.filter(event =>
      event.title.toLowerCase().includes(this.searchEvent.toLowerCase()) ||
      `${event.organisateur?.firstname || ''} ${event.organisateur?.lastname || ''}`.toLowerCase().includes(this.searchEvent.toLowerCase())
    );
  }

  editUser(user: any): void {
    this.selectedUser = user;
    this.editUserForm.patchValue({
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role
    });
    this.showEditUserModal = true;
  }

  updateUser(): void {
    if (this.editUserForm.invalid) return;
    
    const updatedUser = {
      ...this.selectedUser,
      ...this.editUserForm.value
    };
    
    const index = this.users.findIndex(u => u.id === this.selectedUser.id);
    if (index !== -1) {
      this.users[index] = updatedUser;
      localStorage.setItem('users', JSON.stringify(this.users));
      
      if (this.currentUser.id === this.selectedUser.id) {
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        this.currentUser = updatedUser;
      }
      
      this.loadData();
      this.showEditUserModal = false;
      alert('Utilisateur modifié avec succès!');
    }
  }

  deleteUser(userId: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
      this.users = this.users.filter(u => u.id !== userId);
      localStorage.setItem('users', JSON.stringify(this.users));
      
      this.events = this.events.filter(e => e.organisateurId !== userId);
      localStorage.setItem('events', JSON.stringify(this.events));
      
      this.registrations = this.registrations.filter(r => r.userId !== userId);
      localStorage.setItem('registrations', JSON.stringify(this.registrations));
      
      this.loadData();
      this.calculateStats();
      alert('Utilisateur supprimé avec succès!');
    }
  }

  approveEvent(eventId: number): void {
    console.log('=== approveEvent called with eventId:', eventId);
    this.eventBackendService.approveEvent(eventId).subscribe({
      next: (updatedEvent) => {
        // Mettre à jour l'événement dans la liste
        const index = this.events.findIndex(e => e.id === eventId);
        if (index !== -1) {
          this.events[index] = updatedEvent;
        }
        console.log('Événement approuvé:', updatedEvent);
        // Recharger les données pour voir la mise à jour
        this.loadData();
      },
      error: (error) => {
        console.error('Erreur lors de l\'approbation:', error);
      }
    });
  }

  rejectEvent(eventId: number): void {
    console.log('=== rejectEvent called with eventId:', eventId);
    const reason = prompt('Raison du rejet:');
    if (reason) {
      console.log('=== Rejection reason:', reason);
      this.eventBackendService.rejectEvent(eventId, reason).subscribe({
        next: (updatedEvent) => {
          // Mettre à jour l'événement dans la liste
          const index = this.events.findIndex(e => e.id === eventId);
          if (index !== -1) {
            this.events[index] = updatedEvent;
          }
          console.log('Événement rejeté:', updatedEvent);
          // Recharger les données pour voir la mise à jour
          this.loadData();
        },
        error: (error) => {
          console.error('Erreur lors du rejet:', error);
        }
      });
    }
  }

  deleteEvent(eventId: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet événement ?')) {
      this.events = this.events.filter(e => e.id !== eventId);
      localStorage.setItem('events', JSON.stringify(this.events));
      
      this.registrations = this.registrations.filter(r => r.eventId !== eventId);
      localStorage.setItem('registrations', JSON.stringify(this.registrations));
      
      this.loadData();
      this.calculateStats();
      alert('Événement supprimé avec succès!');
    }
  }

  viewEventDetails(event: any): void {
    this.selectedEvent = event;
    this.eventAttendees = this.registrations.filter(r => r.eventId === event.id);
    this.showEventDetailsModal = true;
  }

  // Méthodes pour la gestion des approbations
  openApprovalModal(event: any): void {
    this.selectedEventForApproval = event;
    this.showApprovalModal = true;
    this.rejectionReason = '';
  }

  closeApprovalModal(): void {
    this.showApprovalModal = false;
    this.selectedEventForApproval = null;
    this.rejectionReason = '';
  }

  // Créer un utilisateur
  createUser(): void {
    if (this.createUserForm.invalid) {
      alert('❌ Veuillez remplir tous les champs correctement.');
      return;
    }

    const newUser = {
      id: Date.now(),
      ...this.createUserForm.value,
      createdAt: new Date()
    };

    // Vérifier si l'email existe déjà
    const existingUser = this.users.find(user => user.email === newUser.email);
    if (existingUser) {
      alert('❌ Cet email est déjà utilisé par un autre utilisateur.');
      return;
    }

    this.users.push(newUser);
    localStorage.setItem('users', JSON.stringify(this.users));

    this.showCreateUserModal = false;
    this.createUserForm.reset();
    this.loadData();
    this.calculateStats();

    alert(`✅ Utilisateur ${newUser.name} créé avec succès en tant que ${newUser.role === 'organisateur' ? 'Organisateur' : 'Participant'}!`);
  }

  logout(): void {
    localStorage.removeItem('currentUser');
    this.router.navigate(['/login']);
  }
}