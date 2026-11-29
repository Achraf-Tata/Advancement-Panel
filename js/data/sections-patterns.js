window.GMS_DATA = window.GMS_DATA || {};

window.GMS_DATA.patterns = [
  {
    id: "pattern",
    icon: "DP",
    cssClass: "section-pattern",
    title: "Design Patterns (20)",
    sub: "5 Creational, 7 Structural, 8 Behavioral GoF patterns applied to gym subsystems",
    tasks: [
      {
        id: "PAT-C01", title: "Singleton — DatabaseConnectionManager & Config", priority: "P0",
        desc: "Guarantee a single shared configuration and connection provider via DatabaseConnectionManager.",
        guidance: {
          what: [
            "Singleton ensures one central DatabaseConnectionManager loads application.properties and supplies connections consistently.",
            "DatabaseConnectionManager.java is already implemented with synchronized lazy initialization and resetInstance() for tests."
          ],
          how: [
            "Keep constructor private and expose getInstance() and getInstance(configFileName).",
            "Inject DatabaseConnectionManager into repositories via ServiceFactory instead of calling DriverManager directly.",
            "Verify singleton identity and H2 fallback in DatabaseConnectionManagerTest."
          ],
          files: ["config/DatabaseConnectionManager.java", "test/DatabaseConnectionManagerTest.java"]
        }
      },
      {
        id: "PAT-C02", title: "Factory Method — Notification and Report Factories", priority: "P1",
        desc: "Create NotificationFactory and ReportFactory returning implementations without hardcoding.",
        guidance: {
          what: [
            "Factory Method encapsulates object instantiation behind a creator method.",
            "NotificationFactory selects EmailNotification or ConsoleNotification by channel."
          ],
          how: [
            "Define NotificationFactory.create(NotificationChannel channel).",
            "Define ReportFactory.create(ReportType type) returning MemberListReport, CoachListReport, or PaymentReport.",
            "Callers request instances from the factory rather than calling concrete constructors."
          ],
          files: ["NotificationFactory.java", "ReportFactory.java", "ReportType.java"]
        }
      },
      {
        id: "PAT-C03", title: "Abstract Factory — DAO Families per Environment", priority: "P1",
        desc: "DAOFactory produces compatible repository families for MySQL production or H2 testing.",
        guidance: {
          what: [
            "Abstract Factory creates families of related repositories without specifying concrete classes.",
            "Switching between production MySQL and test H2 requires swapping one factory."
          ],
          how: [
            "Define interface DAOFactory { UserRepository userRepository(); MemberRepository memberRepository(); CoachRepository coachRepository(); }.",
            "Implement MySQLDAOFactory and H2DAOFactory.",
            "ServiceFactory selects the DAOFactory from configuration properties."
          ],
          files: ["DAOFactory.java", "MySQLDAOFactory.java", "H2DAOFactory.java", "ServiceFactory.java"]
        }
      },
      {
        id: "PAT-C04", title: "Builder — Member, Coach, and Invoice Builders", priority: "P1",
        desc: "Replace 13-parameter telescoping constructors with fluent Builders.",
        guidance: {
          what: [
            "memberData currently takes 13 positional arguments, making call sites error-prone.",
            "Builder constructs complex objects step by step with named methods and required-field validation."
          ],
          how: [
            "Add static Builder class inside Member, Coach, and Invoice.",
            "Validate required fields (id, name, email) inside build().",
            "Replace multi-argument constructor calls in mappers and tests with Member.builder()...build()."
          ],
          files: ["Member.java", "Coach.java", "Invoice.java"]
        }
      },
      {
        id: "PAT-C05", title: "Prototype — Membership Plan Templates", priority: "P2",
        desc: "Clone canonical subscription plan templates rather than constructing variants from scratch.",
        guidance: {
          what: [
            "Prototype creates customized subscription plans by copying pre-configured templates.",
            "A StandardMonthlyPlan prototype can be cloned and adjusted for promotional offers."
          ],
          how: [
            "Define interface MembershipPlan { MembershipPlan copy(); double getPrice(); String getDescription(); }.",
            "Store default plans inside PlanRegistry.",
            "Clone prototypes when assigning plans to new members."
          ],
          files: ["MembershipPlan.java", "StandardPlan.java", "AnnualPlan.java", "PlanRegistry.java"]
        }
      },
      {
        id: "PAT-S01", title: "Adapter — JavaMail and JasperReports Adapters", priority: "P1",
        desc: "Isolate third-party email and reporting libraries behind clean domain interfaces.",
        guidance: {
          what: [
            "Adapter translates domain calls into third-party API calls without exposing javax.mail or net.sf.jasperreports to services.",
            "Swapping JavaMail for another provider touches only the adapter."
          ],
          how: [
            "Define NotificationSender { void send(String to, String subject, String body); } and implement JavaMailAdapter.",
            "Define ReportPrinter { void print(String template, Map<String,Object> params, OutputStream out); } and implement JasperReportsAdapter.",
            "Inject adapters via ServiceFactory."
          ],
          files: ["NotificationSender.java", "JavaMailAdapter.java", "ReportPrinter.java", "JasperReportsAdapter.java"]
        }
      },
      {
        id: "PAT-S02", title: "Facade — GymManagementFacade", priority: "P1",
        desc: "Provide a unified entry point coordinating validation, persistence, billing, and email.",
        guidance: {
          what: [
            "Registering a member involves validation, saving to repository, generating an invoice, and sending confirmation.",
            "Facade keeps controllers thin by exposing one cohesive method per workflow."
          ],
          how: [
            "Create GymManagementFacade receiving MemberService, CoachService, BillingService, NotificationSender.",
            "Implement registerMember(MemberRegistrationDTO) and renewSubscription(String memberId, PaymentRequest).",
            "Route AfterLoginController actions through the facade."
          ],
          files: ["GymManagementFacade.java", "MemberService.java", "BillingService.java", "AfterLoginController.java"]
        }
      },
      {
        id: "PAT-S03", title: "Proxy — Role-Based Access Control Proxy", priority: "P1",
        desc: "Wrap sensitive service operations in a Proxy verifying UserSession permissions.",
        guidance: {
          what: [
            "Proxy controls access to the real service without mixing authorization checks into business logic.",
            "Unauthorized users attempting deletion or financial exports receive AccessDeniedException."
          ],
          how: [
            "Implement MemberServiceSecurityProxy implementing MemberService.",
            "Check UserSession role before delegating deleteMember or exportFinancials.",
            "Wire the proxy in ServiceFactory around MemberServiceImpl."
          ],
          files: ["MemberServiceSecurityProxy.java", "UserSession.java", "AccessDeniedException.java"]
        }
      },
      {
        id: "PAT-S04", title: "Decorator — Membership Plan Add-ons", priority: "P2",
        desc: "Dynamically compose add-ons (Locker, Personal Trainer, Sauna) onto base plans.",
        guidance: {
          what: [
            "Decorator attaches optional features at runtime without combinatorial subclasses.",
            "A StandardPlan wrapped in LockerDecorator and TrainerDecorator sums prices and descriptions cleanly."
          ],
          how: [
            "Create abstract MembershipPlanDecorator implementing MembershipPlan and wrapping a delegate.",
            "Implement LockerDecorator, TrainerSessionDecorator, and NutritionPlanDecorator.",
            "Test combined pricing and description stacking with JUnit."
          ],
          files: ["MembershipPlan.java", "MembershipPlanDecorator.java", "LockerDecorator.java", "TrainerSessionDecorator.java"]
        }
      },
      {
        id: "PAT-S05", title: "Composite — Gym Plan Bundles & Composite Validators", priority: "P2",
        desc: "Treat individual plans/rules and groups of plans/rules uniformly through a tree component interface.",
        guidance: {
          what: [
            "Composite lets single items (StandardPlan, SingleRule) and groups (FamilyBundlePlan, CompositeValidator) share one contract.",
            "Calling getTotalPrice() or validate() works identically on leaves and composites."
          ],
          how: [
            "Define PlanBundle implementing MembershipPlan containing List<MembershipPlan> items with aggregate getPrice().",
            "Implement CompositeValidator<T> aggregating List<ValidationRule<T>>.",
            "Test nested plan bundles and multi-rule validation with JUnit."
          ],
          files: ["PlanBundle.java", "MembershipPlan.java", "CompositeValidator.java", "ValidationRule.java"]
        }
      },
      {
        id: "PAT-S06", title: "Bridge — Report Abstraction & Output Renderer", priority: "P2",
        desc: "Decouple report types (Member, Coach, Invoice) from output formats (PDF, CSV, HTML).",
        guidance: {
          what: [
            "Without Bridge, 3 report types x 3 output formats = 9 subclasses.",
            "Bridge splits the Report hierarchy from the ReportRenderer implementor hierarchy."
          ],
          how: [
            "Define ReportRenderer { void renderHeader(...); void renderRows(...); void finish(OutputStream out); }.",
            "Implement PdfRenderer, CsvRenderer, and HtmlRenderer.",
            "Abstract Report holds a ReportRenderer reference and delegates formatting calls."
          ],
          files: ["Report.java", "ReportRenderer.java", "PdfRenderer.java", "CsvRenderer.java", "HtmlRenderer.java"]
        }
      },
      {
        id: "PAT-S07", title: "Flyweight — Shared Schedule & Plan Metadata Cache", priority: "P2",
        desc: "Share immutable intrinsic state (ScheduleSlot, PlanBadgeMetadata) across hundreds of Member rows.",
        guidance: {
          what: [
            "Hundreds of Member objects share identical schedule descriptions, trainer hours, and styling metadata.",
            "Flyweight caches shared immutable objects in a factory instead of duplicating them per row."
          ],
          how: [
            "Extract intrinsic immutable fields into ScheduleFlyweight (slotName, timeRange, colorCode).",
            "Create ScheduleFlyweightFactory caching and returning shared instances by Schedule enum key.",
            "Keep extrinsic per-member data (startDate, endDate, status) on Member."
          ],
          files: ["ScheduleFlyweight.java", "ScheduleFlyweightFactory.java", "Member.java"]
        }
      },
      {
        id: "PAT-B01", title: "Strategy — Payment & Discount Processing", priority: "P1",
        desc: "Encapsulate Cash, Card, and Online payment algorithms behind PaymentStrategy.",
        guidance: {
          what: [
            "Strategy swaps payment algorithms cleanly at runtime based on user selection.",
            "Eliminates long conditional blocks inside billing logic."
          ],
          how: [
            "Define interface PaymentStrategy { PaymentReceipt pay(double amount); }.",
            "Implement CashStrategy, CardStrategy, and OnlineTransferStrategy.",
            "Pass chosen strategy from UI ComboBox to BillingService."
          ],
          files: ["PaymentStrategy.java", "CashStrategy.java", "CardStrategy.java", "BillingService.java"]
        }
      },
      {
        id: "PAT-B02", title: "Observer — Domain Event Bus", priority: "P1",
        desc: "Publish MemberRegisteredEvent and PaymentReceivedEvent to decoupled listeners.",
        guidance: {
          what: [
            "Observer decouples core actions from side effects like sending welcome emails or updating audit logs.",
            "New listeners subscribe without modifying MemberService."
          ],
          how: [
            "Create DomainEventBus supporting subscribe(Class<T>, Consumer<T>) and publish(T event).",
            "Define MemberRegisteredEvent and PaymentReceivedEvent classes.",
            "Register EmailNotificationListener and AuditLogListener at startup."
          ],
          files: ["DomainEventBus.java", "MemberRegisteredEvent.java", "PaymentReceivedEvent.java", "EmailNotificationListener.java"]
        }
      },
      {
        id: "PAT-B03", title: "State — Membership Lifecycle States", priority: "P1",
        desc: "Model membership transitions: PendingPayment -> Active -> DueSoon -> Expired -> Suspended.",
        guidance: {
          what: [
            "State pattern replaces status flag conditionals with explicit state classes.",
            "Each state defines valid transitions and behavior for checkIn(), renew(), and suspend()."
          ],
          how: [
            "Define interface MembershipState.",
            "Implement PendingPaymentState, ActiveState, DueSoonState, ExpiredState, SuspendedState.",
            "Store current MembershipState on Member and delegate lifecycle transitions to it."
          ],
          files: ["MembershipState.java", "ActiveState.java", "ExpiredState.java", "PendingPaymentState.java", "Member.java"]
        }
      },
      {
        id: "PAT-B04", title: "Template Method — Report Generator Skeleton", priority: "P1",
        desc: "Define fixed report pipeline steps in an abstract base class; subclasses supply specifics.",
        guidance: {
          what: [
            "Every report follows fetchData -> validate -> buildParameters -> render -> export.",
            "Template Method locks down the invariant workflow while letting subclasses customize query and parameters."
          ],
          how: [
            "Create abstract class AbstractReportGenerator with final generate(OutputStream out).",
            "Declare abstract hooks loadRows() and templatePath().",
            "Implement MemberReportGenerator, CoachReportGenerator, and PaymentReportGenerator."
          ],
          files: ["AbstractReportGenerator.java", "MemberReportGenerator.java", "CoachReportGenerator.java", "PaymentReportGenerator.java"]
        }
      },
      {
        id: "PAT-B05", title: "Chain of Responsibility — Registration Validation Chain", priority: "P2",
        desc: "Process member registration through linked single-purpose validation handlers.",
        guidance: {
          what: [
            "Chain of Responsibility passes a registration request through discrete rule handlers.",
            "Each handler validates one constraint and delegates to next if valid."
          ],
          how: [
            "Create abstract ValidationHandler { private ValidationHandler next; public void validate(MemberRegistrationDTO dto); }.",
            "Implement RequiredFieldsHandler, EmailFormatHandler, UniqueEmailHandler, PriceRangeHandler.",
            "Link handlers cleanly in MemberValidator."
          ],
          files: ["ValidationHandler.java", "RequiredFieldsHandler.java", "EmailFormatHandler.java", "UniqueEmailHandler.java"]
        }
      },
      {
        id: "PAT-B06", title: "Command — Undoable Gym Operations", priority: "P2",
        desc: "Encapsulate AddMember, DeleteCoach, and RenewSubscription as reversible Command objects.",
        guidance: {
          what: [
            "Command represents user actions as objects with execute() and undo(), enabling action history.",
            "Supports an Undo button in AfterLoginController."
          ],
          how: [
            "Define interface Command { void execute(); void undo(); }.",
            "Implement AddMemberCommand and DeleteMemberCommand storing previous state for rollback.",
            "Maintain a Deque<Command> inside CommandHistory."
          ],
          files: ["Command.java", "AddMemberCommand.java", "DeleteMemberCommand.java", "CommandHistory.java"]
        }
      },
      {
        id: "PAT-B07", title: "Mediator — Dashboard UI Panel Coordinator", priority: "P2",
        desc: "Coordinate interactions between member table, coach table, revenue cards, and filters via DashboardMediator.",
        guidance: {
          what: [
            "In AfterLoginController, updating a member must refresh dashboard totals, table rows, payment status chart, and form fields.",
            "Mediator prevents sub-panels from holding direct references to every other widget."
          ],
          how: [
            "Define interface DashboardMediator { void notify(Component sender, DashboardEvent event); }.",
            "Split AfterLoginController widgets into small components reporting events to DashboardMediator.",
            "Keep cross-widget refresh sequencing in one place inside GymDashboardMediator."
          ],
          files: ["DashboardMediator.java", "GymDashboardMediator.java", "AfterLoginController.java"]
        }
      },
      {
        id: "PAT-B08", title: "Memento — Member Form Draft & Edit Rollback", priority: "P2",
        desc: "Capture snapshots of member or coach records before editing so cancelled edits restore safely.",
        guidance: {
          what: [
            "Memento captures an object's internal state without violating encapsulation so it can be restored later.",
            "Admin editing a member profile or plan can cancel or revert unsaved form changes cleanly."
          ],
          how: [
            "Create immutable MemberSnapshot (Memento) produced by member.createSnapshot() and restored via member.restore(snapshot).",
            "Create DraftCaretaker holding a Deque<MemberSnapshot> stack.",
            "Write JUnit tests verifying restore() reverts all modified attributes accurately."
          ],
          files: ["MemberSnapshot.java", "DraftCaretaker.java", "Member.java"]
        }
      }
    ]
  }
];
