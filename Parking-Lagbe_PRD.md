# Product Design & Requirements Document (PDR)

**Smart Parking & Garage Rental System**

| Field | Details |
| --- | --- |
| Project name | Parking Lagbe |
| Document version | 1.0 |
| Project type | Smart parking and garage-sharing platform |
| Target market | Bangladesh |
| Primary development location | Dhaka, Bangladesh |
| Platform | Android, iOS and Web |
| Development approach | MVP → Testing → Public Launch |
| Project status | Planning and development |
| Currency | Bangladeshi Taka (BDT / ৳) |

## Table of Contents

- [1. Executive Summary](#1-executive-summary)
- [2. Project Background](#2-project-background)
- [3. Problem Statement](#3-problem-statement)
- [4. Proposed Solution](#4-proposed-solution)
- [5. Project Goals and Objectives](#5-project-goals-and-objectives)
- [6. Target Audience](#6-target-audience)
- [7. User Roles and Permissions](#7-user-roles-and-permissions)
- [8. Technology Stack](#8-technology-stack)
- [9. System Architecture](#9-system-architecture)
- [10. Functional Requirements](#10-functional-requirements)
- [11. User Flow](#11-user-flow)
- [12. Garage Management System](#12-garage-management-system)
- [13. Map and Location System](#13-map-and-location-system)
- [14. Parking Lagbe Recommendation System](#14-smart-parking-recommendation-system)
- [15. Booking Management System](#15-booking-management-system)
- [16. Payment System](#16-payment-system)
- [17. Cancellation and Automatic Booking Expiration](#17-cancellation-and-automatic-booking-expiration)
- [18. Review and Rating System](#18-review-and-rating-system)
- [19. Dashboard Requirements](#19-dashboard-requirements)
- [20. Database Design](#20-database-design)
- [21. API and Backend Requirements](#21-api-and-backend-requirements)
- [22. UI/UX Design Guidelines](#22-uiux-design-guidelines)
- [23. Application Screens](#23-application-screens)
- [24. Security Requirements](#24-security-requirements)
- [25. Non-Functional Requirements](#25-non-functional-requirements)
- [26. Error Handling](#26-error-handling)
- [27. Development Phases](#27-development-phases)
- [28. Testing and Acceptance Criteria](#28-testing-and-acceptance-criteria)
- [29. Future Scope](#29-future-scope)
- [30. Success Metrics](#30-success-metrics)
- [31. Team Responsibilities](#31-team-responsibilities)
- [32. MVP Feature Priority](#32-mvp-feature-priority)
- [33. Existing Issues and Technical Risks](#33-existing-issues-and-technical-risks)
- [34. Business Rules Summary](#34-business-rules-summary)
- [35. Final Product Vision](#35-final-product-vision)
- [36. Product Decisions Requiring Team Approval](#36-product-decisions-requiring-team-approval)
- [37. Final Deliverables Checklist](#37-final-deliverables-checklist)

## 1. Executive Summary

Parking Lagbe is a digital parking marketplace designed to connect drivers who need parking spaces with apartment owners, building owners and garage owners who have unused parking capacity.

In many urban areas of Bangladesh, drivers may struggle to find convenient parking spaces. At the same time, some privately owned garages may remain partially or completely unused during certain hours of the day.

The proposed platform will allow garage owners to list their available parking spaces, set prices, specify operating hours and provide their exact locations. Drivers will be able to discover nearby garages, compare prices and ratings, reserve parking spaces and complete payments before their booking begins.

The platform will combine:

- Interactive maps
- GPS-based location detection
- Parking space management
- Online booking
- Payment management
- Automatic booking expiration
- Parking Lagbe recommendations
- Customer reviews and ratings
- Separate dashboards for customers and garage owners

The initial system will focus on providing a convenient, affordable and reliable parking-sharing experience suitable for the Bangladeshi market.

## 2. Project Background

Bangladesh's urban areas face transportation and parking management challenges. In busy commercial and residential areas, drivers may spend additional time searching for parking spaces or park their vehicles along roads when convenient alternatives are unavailable.

Meanwhile, residential apartment buildings, private properties and other establishments may have parking spaces that remain unused at different times.

These unused spaces represent an opportunity to develop a sharing-based parking marketplace.

Parking Lagbe aims to connect these two groups:

| Group             | Existing situation                    | Platform benefit                                    |
| ----------------- | ------------------------------------- | --------------------------------------------------- |
| Drivers           | Difficulty finding convenient parking | Easily discover and reserve parking                 |
| Apartment owners  | Unused garage capacity                | Opportunity to earn additional income               |
| Garage owners     | Manual parking management             | Digital booking and management                      |
| Urban communities | Roadside parking pressure             | Potential reduction in unnecessary roadside parking |

The platform is intended to improve parking accessibility and utilization. Actual traffic and congestion reductions should be measured through real-world usage rather than assumed.

## 3. Problem Statement

The project addresses the following problems:

### 3.1 Difficulty finding parking

Drivers may need to search multiple locations before finding a suitable parking space, particularly in busy areas.

### 3.2 Unnecessary roadside parking

When suitable parking is unavailable, drivers may park on roads, potentially affecting traffic flow and pedestrian movement.

### 3.3 Underutilized private parking spaces

Apartment buildings and private garages may have unused spaces during particular hours, even when nearby drivers are searching for parking.

### 3.4 Lack of centralized information

Drivers may not know:

- Which garages are nearby
- Whether spaces are available
- How much parking costs
- Whether a garage is open
- What amenities are available
- Whether a garage is reliable

### 3.5 Inefficient manual management

Garage owners may have difficulty managing:

- Parking capacity
- Reservations
- Customer information
- Payment records
- Booking schedules
- Reviews and earnings

### 3.6 Lack of transparent pricing

Without a centralized platform, drivers may have difficulty comparing parking prices and identifying affordable options.

## 4. Proposed Solution

Develop a smart parking marketplace that enables garage owners to rent unused parking spaces to drivers through a centralized digital platform.

### 4.1 How the system works

Figure 1: High-level parking marketplace workflow.

### 4.2 Main capabilities

- Register and authenticate users.
- Allow garage owners to publish garages.
- Display garages on an interactive map.
- Detect the customer's current location.
- Recommend nearest and cheapest parking.
- Allow customers to reserve available parking.
- Require payment before the booking start time.
- Automatically expire unpaid bookings.
- Allow customers to cancel reservations.
- Automatically release parking capacity after booking completion.
- Allow eligible customers to submit reviews.
- Automatically calculate garage ratings.
- Provide dashboards for both user roles.

## 5. Project Goals and Objectives

### 5.1 Primary goals

- Make unused private parking spaces accessible to drivers.
- Reduce the time required to discover suitable parking.
- Create an additional income opportunity for garage owners.
- Improve the utilization of existing parking infrastructure.
- Digitize parking reservations and management.
- Provide transparent pricing in BDT.
- Improve parking accessibility through location-based discovery.

### 5.2 Business objectives

- Establish a scalable garage-sharing marketplace.
- Attract both garage owners and drivers.
- Generate revenue through a future commission model.
- Build a trusted parking community through verified bookings and reviews.
- Expand from Dhaka to other cities in Bangladesh.

### 5.3 Technical objectives

- Build a cross-platform application.
- Use Supabase as the centralized backend.
- Implement secure role-based authentication.
- Prevent overbooking and inconsistent parking availability.
- Automate booking lifecycle management.
- Minimize map infrastructure costs.
- Build a maintainable TypeScript-based codebase.

### 5.4 Potential Sustainable Development Goals

The project may contribute toward:

- SDG 9: Industry, Innovation and Infrastructure
- SDG 11: Sustainable Cities and Communities
- SDG 12: Responsible Consumption and Production
- SDG 8: Decent Work and Economic Growth

These are intended contribution areas, not measured outcomes.

## 6. Target Audience

### 6.1 Primary users

#### A. Private car owners

People who need temporary parking near:

- Offices
- Universities
- Shopping malls
- Restaurants
- Markets
- Residential buildings
- Commercial areas

#### B. Apartment and garage owners

People who have:

- Empty parking spaces
- Partially occupied garages
- Private parking facilities
- Unused residential parking capacity

#### C. Commercial garage operators

Businesses that want to manage their parking spaces digitally.

### 6.2 Initial target locations

The first deployment can focus on selected areas of Dhaka, such as:

- Uttara
- Mirpur
- Dhanmondi
- Gulshan
- Banani
- Bashundhara Residential Area
- Motijheel
- Mohammadpur

Expansion locations are proposed, not confirmed launch coverage.

### 6.3 User personas

![Introducing a new safety feature in Bangladesh: Driving Hours Limit](https://images.openai.com/static-rsc-4/ONco3bRZwQwNisorLxTwpI7FD0gl_QduPaDEbyUuJjLSH2aJm-eX1CemF03FmFYxzEHWy6epykIuWKO4IGotYnxRCn-WNMmV-wdIec-vyzFHigGcRvXGFcdEWj8g0SrKtO0BlP0OlujuB15fujOgpbDcoUC9a6E0r9_U5BBrTnddqf-iA_94IHaKr8GFYBwn?purpose=fullsize)

Customer persona

Private car owner

Needs

- Affordable parking
- Nearby availability
- Quick booking
- Transparent pricing
- Secure parking

![PRIMROSE | Credence](https://images.openai.com/static-rsc-4/CrxlYGvqNJg9GOVCuO4PMBfsF1suNtXXzC3sZfEVCV7EKCuEa1JOsOJPbWdn8XEcaMBRicQ_lRIgjHxl-XsuRUT0CduYZVt1gVyuBTVmX3tG9erqZ77kF-lJ64Eqzw0uuCckIdbGhK7KddGb30c-OV9QWtYdKmVmzXq7OHUD8-wv42Q8mHDCgQnhnE8WCzjD?purpose=fullsize)

Owner persona

Apartment garage owner

Needs

- Rent unused spaces
- Manage reservations
- Flexible operating hours
- Track income
- Control garage information

## 7. User Roles and Permissions

The system will initially support two primary roles.

### 7.1 Customer (`user`)

The customer is a person who wants to find and reserve parking.

#### Responsibilities and capabilities

- Register and log in.
- Manage profile information.
- Add and manage vehicle information.
- Detect current location.
- Browse available garages.
- Search for parking.
- Filter garages.
- View garages on the map.
- View garage details and reviews.
- Reserve parking.
- Complete payment.
- Cancel bookings.
- View booking history.
- Submit eligible reviews.
- Receive booking-related notifications.

### 7.2 Garage Owner (`owner`)

The owner is a person who provides parking spaces.

#### Responsibilities and capabilities

- Register and log in as a garage owner.
- Create garage listings.
- Upload garage images.
- Set parking capacity.
- Set hourly pricing.
- Specify operating hours.
- Specify amenities.
- Edit garage information.
- Manage garage visibility.
- View customer bookings.
- View booking history.
- Monitor earnings.
- View customer reviews.
- Open or close garage listings.

### 7.3 Administrator (recommended operational role)

Although the main marketplace has two primary user roles, an administrative role is recommended for platform management.

#### Capabilities

- Monitor registered users.
- Review garage listings.
- Manage reported garages.
- Suspend inappropriate accounts.
- Monitor bookings and payments.
- Manage disputes.
- View platform analytics.
- Manage platform commissions in future versions.

### 7.4 Role permission matrix

| Feature             | Guest | Customer | Owner | Admin |
| ------------------- | ----- | -------- | ----- | ----- |
| Browse garages      | ✓     | ✓        | ✓     | ✓     |
| View garage details | ✓     | ✓        | ✓     | ✓     |
| Create booking      | —     | ✓        | —     | —     |
| Make payment        | —     | ✓        | —     | —     |
| Cancel own booking  | —     | ✓        | —     | —     |
| Submit review       | —     | ✓        | —     | —     |
| Create garage       | —     | —        | ✓     | —     |
| Edit own garage     | —     | —        | ✓     | —     |
| Manage own bookings | —     | —        | ✓     | —     |
| View own earnings   | —     | —        | ✓     | —     |
| Manage all garages  | —     | —        | —     | ✓     |
| Manage all users    | —     | —        | —     | ✓     |
| Manage disputes     | —     | —        | —     | ✓     |

Role policy: A single account may support multiple roles in the future. For the initial implementation, separate customer and owner roles are sufficient unless the team decides to support role switching securely.

## 8. Technology Stack

### 8.1 Recommended architecture

The existing project context includes a Next.js web application and a new React Native project using Expo. Both can share the same Supabase backend.

Figure 2: Proposed shared-backend architecture.

### 8.2 Frontend — Mobile application

| Technology                            | Purpose                           |
| ------------------------------------- | --------------------------------- |
| React Native                          | Cross-platform mobile application |
| Expo Managed Workflow                 | Development and build management  |
| TypeScript                            | Type safety                       |
| TSX                                   | React Native UI components        |
| Expo Router                           | File-based navigation             |
| React Native StyleSheet or NativeWind | UI styling                        |
| Expo Location                         | GPS and current location          |
| Expo Notifications                    | Push notifications                |
| Expo Image Picker                     | Garage image selection            |
| Supabase JS                           | Backend communication             |
| TanStack Query (recommended)          | Server-state management           |
| React Hook Form (recommended)         | Form management                   |
| Zod (recommended)                     | Input validation                  |

### 8.3 Frontend — Web application

| Technology       | Purpose                   |
| ---------------- | ------------------------- |
| Next.js          | Web application framework |
| React            | UI components             |
| TypeScript / TSX | Application development   |
| Tailwind CSS     | Styling                   |
| React Leaflet    | Interactive web maps      |
| Leaflet          | Map interaction           |
| Supabase JS      | Backend communication     |
| Lucide React     | Icons                     |

### 8.4 Backend

| Technology              | Purpose                       |
| ----------------------- | ----------------------------- |
| Supabase                | Backend platform              |
| PostgreSQL              | Relational database engine    |
| Supabase Auth           | Authentication                |
| Supabase Storage        | Image storage                 |
| Supabase Realtime       | Live database updates         |
| Supabase Edge Functions | Secure server-side operations |
| PostgreSQL Functions    | Business logic                |
| PostgreSQL Triggers     | Automated database updates    |
| Row Level Security      | Database access control       |
| Scheduled Jobs          | Automatic booking processing  |

Clarification: Supabase is the backend platform, while PostgreSQL is the actual relational database engine used within Supabase. They are complementary, not alternative database selections.

### 8.5 Map and location technologies

| Technology                        | Purpose                                 |
| --------------------------------- | --------------------------------------- |
| OpenStreetMap                     | Geographic map data                     |
| Leaflet                           | Web map rendering                       |
| React Leaflet                     | React integration                       |
| Expo Location                     | Mobile GPS detection                    |
| Haversine formula                 | Initial distance calculation            |
| PostGIS (optional)                | Advanced geographic queries             |
| Nominatim or alternative geocoder | Address lookup, subject to usage policy |

#### Mobile map consideration

The mobile team should select an Expo-compatible native map renderer that supports the chosen OpenStreetMap-compatible tile source.

`react-native-maps` is a map component, but simply installing it does not guarantee that every platform will use OpenStreetMap tiles by default. The provider, attribution, tile policy and Expo compatibility must be verified.

OpenStreetMap data is openly available, but third-party tile hosting and routing services may impose usage limits or costs. A production deployment should use an appropriate tile provider rather than assume unlimited free access.

### 8.6 Development tools

- VS Code
- Cursor IDE
- Git
- GitHub
- Expo Go
- Expo Development Build when required
- Android Studio emulator
- Supabase Dashboard
- Figma
- Postman or equivalent API testing tools
- ESLint
- Prettier

### 8.7 Expo SDK policy

- Use a mutually compatible stable Expo SDK and Expo Go version.
- Select the SDK according to current official compatibility at implementation time.
- Do not independently downgrade Expo without checking React Native, Metro and package compatibility.
- Maintain the lockfile in Git.
- Run Expo dependency validation before release.
- Use a development build when native functionality is unavailable in Expo Go.

The exact SDK version should be recorded after the current compatibility issue is resolved.

## 9. System Architecture

### 9.1 Architectural pattern

The project will follow a client-server architecture with a shared backend.

#### Client layer

- React Native mobile application
- Next.js web application
- Customer interface
- Owner interface

#### Backend layer

- Authentication
- Business rules
- Booking validation
- Payment verification
- Review management
- Notification processing
- Database security

#### Database layer

- User profiles
- Garages
- Vehicles
- Bookings
- Payments
- Reviews
- Notifications

#### External service layer

- Map tiles
- Geolocation
- Payment gateway
- Push notification service
- Image storage

### 9.2 Suggested repository structure

If the mobile and web applications are maintained together:

```text
smart-parking/
├── apps/
│   ├── mobile/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── constants/
│   │   ├── types/
│   │   └── utils/
│   │
│   └── web/
│       ├── app/
│       ├── components/
│       ├── features/
│       ├── lib/
│       └── types/
│
├── packages/
│   ├── database-types/
│   ├── shared-validation/
│   └── shared-utils/
│
├── supabase/
│   ├── migrations/
│   ├── functions/
│   └── tests/
│
├── docs/
├── package.json
└── README.md
```

If the existing Next.js repository is already developed, the team may instead keep separate mobile and web repositories initially while sharing the same Supabase project.

### 9.3 Mobile feature-based structure

```text
app/
├── (auth)/
│   ├── login.tsx
│   ├── register.tsx
│   └── forgot-password.tsx
│
├── (customer)/
│   ├── home.tsx
│   ├── map.tsx
│   ├── bookings.tsx
│   └── profile.tsx
│
├── (owner)/
│   ├── dashboard.tsx
│   ├── garages/
│   │   ├── create.tsx
│   │   └── [id]/
│   │       └── edit.tsx
│   └── bookings.tsx
│
├── garage/
│   └── [id].tsx
│
└── _layout.tsx
```

The exact route names may be adapted to the existing project.

## 10. Functional Requirements

### 10.1 Authentication and account management

| ID     | Requirement                             | Priority |
| ------ | --------------------------------------- | -------- |
| FR-001 | Register with email and password        | Must     |
| FR-002 | Select customer or garage owner role    | Must     |
| FR-003 | Log in securely                         | Must     |
| FR-004 | Log out                                 | Must     |
| FR-005 | Recover forgotten password              | Must     |
| FR-006 | Create linked user profile              | Must     |
| FR-007 | Protect role-specific routes            | Must     |
| FR-008 | Edit profile information                | Should   |
| FR-009 | Delete account according to data policy | Should   |
| FR-010 | Phone authentication                    | Future   |

#### Registration information

- Full name
- Email address
- Password
- Phone number (optional initially)
- User role
- Terms and privacy consent

#### Authentication rules

- Authentication must use Supabase Auth.
- Passwords must never be stored in a custom plaintext field.
- Users must not be able to grant themselves privileged roles.
- Owner access must be enforced at the database level.
- Profile creation should work reliably even when email verification is enabled.
- Existing users should have their profiles migrated without losing accounts.

### 10.2 Vehicle management

| ID     | Requirement                   | Priority |
| ------ | ----------------------------- | -------- |
| FR-011 | Add vehicle information       | Should   |
| FR-012 | Edit vehicle information      | Should   |
| FR-013 | Delete vehicle information    | Should   |
| FR-014 | Select vehicle during booking | Should   |

#### Vehicle fields

- Vehicle type
- Vehicle brand (optional)
- Vehicle model (optional)
- Registration number
- Vehicle color (optional)

#### Supported vehicle types

- Car
- Motorcycle
- SUV
- Other supported types

The initial release may focus on private cars.

### 10.3 Garage management

| ID     | Requirement                      | Priority |
| ------ | -------------------------------- | -------- |
| FR-015 | Create a garage listing          | Must     |
| FR-016 | Edit existing garage             | Must     |
| FR-017 | Upload garage image              | Must     |
| FR-018 | Set total parking capacity       | Must     |
| FR-019 | Set hourly price                 | Must     |
| FR-020 | Set opening and closing time     | Must     |
| FR-021 | Set amenities                    | Must     |
| FR-022 | Add optional description         | Must     |
| FR-023 | Set garage coordinates           | Must     |
| FR-024 | Enable or disable garage listing | Must     |
| FR-025 | Delete or archive garage         | Should   |

### 10.4 Garage discovery

| ID     | Requirement                       | Priority |
| ------ | --------------------------------- | -------- |
| FR-026 | Display garages on map            | Must     |
| FR-027 | Show custom “P” marker            | Must     |
| FR-028 | Detect current user location      | Must     |
| FR-029 | Show nearby garages               | Must     |
| FR-030 | Search by location or garage name | Should   |
| FR-031 | Filter by price                   | Should   |
| FR-032 | Filter by availability            | Must     |
| FR-033 | Filter by amenities               | Should   |
| FR-034 | Sort by distance                  | Must     |
| FR-035 | Sort by price                     | Must     |
| FR-036 | Sort by rating                    | Should   |
| FR-037 | Book directly from map popup      | Must     |

### 10.5 Booking management

| ID     | Requirement                                       | Priority |
| ------ | ------------------------------------------------- | -------- |
| FR-038 | Select booking start time                         | Must     |
| FR-039 | Select booking end time                           | Must     |
| FR-040 | Validate booking time                             | Must     |
| FR-041 | Calculate booking price                           | Must     |
| FR-042 | Reserve available capacity                        | Must     |
| FR-043 | Prevent overbooking                               | Must     |
| FR-044 | View booking history                              | Must     |
| FR-045 | Cancel booking                                    | Must     |
| FR-046 | Automatically expire unpaid bookings              | Must     |
| FR-047 | Automatically complete finished bookings          | Must     |
| FR-048 | Release capacity after completion or cancellation | Must     |

### 10.6 Payment management

| ID     | Requirement                                      | Priority                       |
| ------ | ------------------------------------------------ | ------------------------------ |
| FR-049 | Display total payment in BDT                     | Must                           |
| FR-050 | Track payment status                             | Must                           |
| FR-051 | Verify payment before confirming                 | Must                           |
| FR-052 | Require payment before booking start             | Must                           |
| FR-053 | Store payment transaction reference              | Must                           |
| FR-054 | Process refunds according to cancellation policy | Should                         |
| FR-055 | Integrate a live payment gateway                 | Must before public paid launch |

During internal development, a clearly labelled test payment mode may be used. It must not be presented as real payment processing.

### 10.7 Reviews and ratings

| ID     | Requirement                                        | Priority |
| ------ | -------------------------------------------------- | -------- |
| FR-056 | Submit a 1–5 star review                           | Must     |
| FR-057 | Add optional review comment                        | Should   |
| FR-058 | Allow only eligible booking customers              | Must     |
| FR-059 | Prevent duplicate booking reviews                  | Must     |
| FR-060 | Calculate average rating automatically             | Must     |
| FR-061 | Calculate total review count automatically         | Must     |
| FR-062 | Show reviews in a popup                            | Must     |
| FR-063 | Keep pending review option visible until submitted | Must     |

## 11. User Flow

### 11.1 Customer journey

#### Detailed customer steps

- Open the application.
- Register or log in when required.
- Allow or decline location access.
- View nearby garages or search manually.
- Select a garage from a card or map marker.
- View garage information.
- Select the parking period.
- Review the calculated price.
- Confirm the reservation.
- Complete payment before the deadline.
- View booking confirmation.
- Use the garage during the booked period.
- View the completed booking.
- Submit a review when eligible.

### 11.2 Garage owner journey

- Register as a garage owner.
- Log in.
- Open the owner dashboard.
- Select Add New Garage.
- Enter garage information.
- Upload an image.
- Select the garage location on the map.
- Set parking capacity.
- Set price and operating hours.
- Add amenities.
- Add an optional description.
- Publish the garage.
- Receive reservations.
- Monitor booking status.
- Track earnings and customer reviews.
- Update garage information whenever necessary.

### 11.3 Garage creation journey

- Owner opens the garage creation page.
- Enters basic information.
- Enters address information.
- Uses current location or manually selects a map position.
- Reviews latitude and longitude.
- Enters pricing and parking capacity.
- Specifies operating hours.
- Selects amenities.
- Uploads image.
- Adds optional description.
- Submits the form.
- System validates ownership and data.
- Garage is saved and appears according to its listing status.

## 12. Garage Management System

### 12.1 Create garage form design

The form must be clean, modern and optimized for Bangladeshi addresses.

#### Visual design direction

![ParkEzy - Parking Lagbe Solutions](https://images.openai.com/static-rsc-4/2_XifIwtLV3-kUOWHgyBdiuGwgoCeXEApLsZYFPA9KBCw9IuLX2HGrzUkJRq4qXYyi1-mrreGuREcTgajD5VPsQTHWUR8_ZCpxNN6jRsJaPKojZtf2ifNlPDsF01M2vOthEaENKB4La2Xs7xNY4l96QUR2SnmFviME6dhBX2wDlDvV2xZBCj-2jERJqFKDfG?purpose=fullsize)

![RealStateX - Property Buy, Rent & Sell Classified Real Estate React Native Mobile App Template by DexignZone](https://images.openai.com/static-rsc-4/7git0f63a4HJQfILaIKSVmInkrjfdEXO5SYIonTa01dfDd3cGcZITxAQ8jKnep0csxa8h2wuIQHgAclvWgNaGcpo3gXHeTRewB99QxaJuIcMCfCsfCiDqfM-wCdo1K-6yMuEhziY0wf8RqlqfZhhwc_qC1SdkFoFwe_DaTUHrDrp55e4LRUgAVpk99pzlCIX?purpose=fullsize)

![Berger Painting Service App by Nayem Islam on Dribbble](https://images.openai.com/static-rsc-4/gQ8lGeqWn9fkPyT4_PaXruboQU3jlPBbgSIUxPK0p5g2ttnkcW65CVDZFspUxAeDllo4O6KC1wAoSLln4th4X9oNQFnyIEm4PDa3oAhlgvJqVos1mxeUwqSTQ104NmwFQNG32eZpakPLC9kX99MQEaPxQi0hOnOInar0grrBLDvtkH7xNq2z88kJgYT3juVf?purpose=fullsize)

These are visual references, not existing application screens.

### 12.2 Section A — Basic information

| Field                | Type           | Required |
| -------------------- | -------------- | -------- |
| Garage name          | Text           | Yes      |
| Garage image         | Image upload   | Yes      |
| Vehicle type         | Selection      | Yes      |
| Total parking spaces | Integer        | Yes      |
| Garage description   | Multiline text | No       |

#### Example

- Garage name: Abir Home Parking
- Vehicle type: Car
- Total spaces: 2
- Description: Covered residential parking near the main road.

### 12.3 Section B — Address information

| Field           | Type              | Required    |
| --------------- | ----------------- | ----------- |
| Division        | Selection         | Recommended |
| District        | Selection         | Yes         |
| Area / locality | Text or selection | Yes         |
| Full address    | Text              | Yes         |
| Landmark        | Text              | No          |
| Postal code     | Text              | No          |

#### Bangladesh-specific examples

- District: Dhaka
- Area: Matikata
- Address: 445, Matikata
- Landmark: Near local market

The address structure should support informal local landmarks as well as formal street addresses.

### 12.4 Section C — Map location

The owner must be able to select the exact physical garage location.

#### Features

- Interactive OpenStreetMap-based map.
- Default center around Dhaka when no location is available.
- Use My Current Location button.
- GPS permission request.
- Click or tap on map to move marker.
- Draggable marker where supported.
- Display selected latitude.
- Display selected longitude.
- Confirm selected location.
- Manual location selection if GPS permission is denied.

#### Map interaction example

![Google Maps Widget | FlutterFlow Documentation](https://images.openai.com/static-rsc-4/9Iy0_4p2YolgayQtVlH848UEa3Np1Bc1jLK5b4E76m1Mi-26GouRr8818GeJpfuhv-r2LhvtiocCm4FUCm3viytUnjKQHI4xuIJtjmNpQ2bYBnHg6HuaXhHIrV7lOznpEm3-LmlL45rq5jtBpUAoxHKNqLoYk7EM5wmiVDDR7KZHgl25Xsdafxep5bdntR1_?purpose=fullsize)

![Scrapr | Sell scrap online](https://images.openai.com/static-rsc-4/fr9msJMaAEUsK7UqNMfJPTCa8Xn3pBDbmbe6HNYuQnBUqSPFDr_aVSY9vDaVi3chXyJ2XdinQr1xPucBmRYmTZl1SgKeVNiD6unMP8uI1MGfhcPZgxRPs6m_UzZXvTOjmo4_o8UUxfqmrqx5qKojC-mXydr6Gkf0DLP2WkGYsjNx7ybo6ZkHRCV8PsuIW83P?purpose=fullsize)

![open_street_map_search_and_pick - Flutter package in Location, Place & Address Picker category | Flutter Gems](https://images.openai.com/static-rsc-4/4WnSO45Ft5M-7Qi__1EEp70MzcGSUOc0cdUTfJcgoZ1vtUAn2Ok0xey-Q4SXo8xvTrKGQCpEbykFotLDujqFlgZYl5jc27BOqdk7aZ7qikD12xA5wM2GBKSqBHT220UIRoGrByDNCmiCy3iRujomywirQFbVyg5Lr_hI-NyAQ8jsxU8QStgw8lvRcVbjVG6T?purpose=fullsize)

![Comparateur d'auto-écoles : prix et avis | PermiFast](https://images.openai.com/static-rsc-4/-bs-0-hKCjF2bxdJbmQEiARnG7eRQUdCNOgKfDAF5VwZvtKKMkeZ94z5NdSvdE-ExQw1Ap8Vx213DTpDTOITW53PQgTh-c_rnIQxpPZxIunf4-EJlHauV9BD1NQYVLjAGVMr1I8KgLI8R7sLsGkhHmi-3JEdvLAOOb8OJMbfH1qQgNqMRYdOvdA9DfSama6o?purpose=fullsize)

![Sellify - Classified Ads App - Buy & Sell App - Classified Ads Listing Full Solution by cscode_tech](https://images.openai.com/static-rsc-4/L5tu9F_97FsYkzpeLC8tLxCPPpJL5kRQFlJzmH--lVP9lICjJNDhmvXQDAVymyPRyJfRdiSvxVG9Nx7KjHoKklD2fv9tI9mS2m0bmJ-Hcre870rz174k9MbzyvgiiI-8oXxP6tT0O8rgH_IUqR_rLO3f2i15nb2as-X1W4dE3GCdUqzLLTiVeEgPmVVREIeE?purpose=fullsize)

![map_location_picker_flutter - Dart API docs](https://images.openai.com/static-rsc-4/DDw-qbIvgFqZIb43MuUij2sqopXfONrMmOvB925US6FtuA_-WQBRfYYF9tLYMZPvEV7Q4mjR_fMVnxMkgVnl1KvkTQHrFGT3r7Xa0OZmilcxWk3OZa_J_1lW6zIV2VrfCZav0WZ9XZol7oNCpaGD5_6clImbnt3N8ETHvs_HS3Lnid9zMXoJx-YjdE_VpXOU?purpose=fullsize)

![Fixora – On Demand Home Services Booking App | Salon, Barber, Handyman | Multi Vendor Full Solution by cscode_tech](https://images.openai.com/static-rsc-4/siqgjHDPqAiHCJtFUuuK6kSnu9igL_I4NilTLxc9UpmpmNBWY-GU-Rq4DtjDNJlpAmGUFhDvfCM9-1xFdJA2X-PNQKZs50L51H2-d3V6WqCIzal3-agzh9OklPvgdN4KvSIGcT8NBKuxjDp-kOIJW68fk9tUmLZaRJ39wrgRB3yUaSr25_YPA_DtNwgNrhBD?purpose=fullsize)

![4 App Template| Home Service Finder App| Home Service Provider App| Service Booking app| Handyman by verbosetechlabsllp](https://images.openai.com/static-rsc-4/1aqABZLLgCXmEUpDHI63bgKX7Ahr_JbjmLAqs60XMVG_N03PRoSKHz_TU6OlY2wc5spDmzs_BmDnmcpunCesu3UzXo2uKMJl2DAJva-rxSbJZaPBafaP0us1QX3e5dbhm-VhedgYB86ctgyq_N5hBswBR9l048Zv4A1Vo0hPVzhl2L8jEgPx4U6X6abjk8ZT?purpose=fullsize)

![Lyft Onboarding Flow on iOS | Page Flows](https://images.openai.com/static-rsc-4/vjbicfFCnHAZGNQr031uY_E_YgVDibX6NFiv_T8ijXHKUKXTkVofkFRT0KrBPOXy5ubZSezmeS3Y2vnBF8jVf7kIklPEvFVYl5Sgnb3_8hfB-NBwGzAVx07rCHy5C8nQ-xm0zX7mcsZ6tY5J5LTnZIj_UcgIpbDGZgeZLiQF5ciec67Ofd6TjraR4BJ6PZMa?purpose=fullsize)

![Ionic Leaflet Plugins (OpenStreetMap) App](https://images.openai.com/static-rsc-4/LkMadAyXVu4Q1N8Gv9W146WpGSeiTHK4-4rjoVGWvgH58aoPqGJufFbf3Z12DXHSF3GT_6nn3YNoQ1IG7URZigelllB5GMQlG-mb-4sM8QoAIs7IIzpW048aRAD1dp6Rh_-1AgImR8rrRWMhMS4oWNQ69xyC5oEdneJTMhU3rasL-l_ByEFnntU5QPRJdqDB?purpose=fullsize)

![Getir - Onboarding | App Fuel](https://images.openai.com/static-rsc-4/-mE-vARDyrhzAgVu6Kvb0OgPkL2gblSN3Aer7mwgN2M1OATKt1ZDUXZpBKv124pf6Q_jmEJxzxlkmoOmMc28AZqWuYrFJvVm3M_Vfm_rgsRlnAVqrWctq4VLUUoXC-ikuF7TpdUIl6u1ucy9zaarkFy966AdpNWXaTTzMszn5e2YzsE6QYDN0PIfw2dSoAJJ?purpose=fullsize)

#### Coordinate rules

- Latitude must be valid.
- Longitude must be valid.
- Coordinates must not be null for published garages.
- The system should allow locations across Bangladesh, not only Dhaka.
- Current GPS location must not overwrite a manually selected location unexpectedly.
- Store coordinates as numeric values.

### 12.5 Section D — Pricing and capacity

| Field            | Type          | Validation                |
| ---------------- | ------------- | ------------------------- |
| Hourly price     | Decimal       | Greater than zero         |
| Total spaces     | Integer       | At least 1                |
| Booking interval | Configuration | Defined by business rules |

#### Currency

- Currency: BDT
- Symbol: ৳
- Example: ৳45.00/hour
- No dollar symbol anywhere in the application.

All monetary calculations must use fixed-precision values or minor currency units, not floating-point arithmetic.

### 12.6 Section E — Operating hours

Required fields:

- Opening time
- Closing time
- Operational status

Example:

- Opening: 6:00 AM
- Closing: 11:30 PM

#### Rules

- Bookings must fall within garage operating hours.
- A garage can be temporarily closed by its owner.
- Overnight operating hours should either be explicitly supported or disallowed in MVP.
- Bangladesh time zone must be used when interpreting garage schedules.
- A 24-hour operation option may be added if supported by the backend.

Recommended MVP: Support a consistent daily schedule initially, with overnight scheduling added only after testing.

### 12.7 Section F — Amenities

Recommended amenities:

| Amenity         | Description                       |
| --------------- | --------------------------------- |
| CCTV            | Security camera available         |
| Covered parking | Protection from rain and sunlight |
| Security guard  | On-site security                  |
| Gated entrance  | Controlled entry                  |
| Lighting        | Adequate parking lighting         |
| Wide entrance   | Easier vehicle access             |
| EV charging     | Charging facility                 |
| Car wash        | Optional washing facility         |
| Disabled access | Accessible facilities             |
| Indoor parking  | Indoor garage space               |

The owner selects applicable amenities using checkboxes or selectable chips.

Amenities must not be displayed unless selected by the owner.

### 12.8 Section G — Optional description

- Textarea input.
- Clearly marked as optional.
- Empty value stored as null or empty according to database convention.
- Maximum length defined by validation rules.
- No placeholder description should be saved as real data.

### 12.9 Garage publishing rules

A garage can be published only when:

- Required fields are complete.
- Valid coordinates are selected.
- Hourly price is valid.
- Total capacity is valid.
- Operating hours are valid.
- The authenticated user has owner permission.
- The owner is associated with the garage record.

### 12.10 Edit garage

The edit page must:

- Load existing garage data.
- Pre-fill every editable field.
- Show existing image.
- Allow image replacement.
- Allow coordinate adjustment.
- Update only the selected garage.
- Prevent unauthorized editing.
- Return to the appropriate owner screen after successful update.
- Preserve active bookings.

#### Routing requirement

The Edit button must open the actual editable garage page, not redirect to the homepage.

Example web route:

`/garages/[id]/edit`

The mobile route should follow the chosen Expo Router structure.

## 13. Map and Location System

### 13.1 Main map features

The map is one of the core components of Parking Lagbe.

It must support:

- Displaying all eligible garage listings.
- Displaying nearby garages.
- Showing custom parking markers.
- Showing the customer's location.
- Selecting garages directly from the map.
- Opening garage information in a popup or bottom sheet.
- Starting a booking from the popup.
- Highlighting recommended garages.
- Updating marker availability.

### 13.2 Custom parking markers

| State | Color |
| --- | --- |
| Available | Purple |
| Full | Red |
| Selected | Deep purple |

#### Marker rules

| Condition            | Marker                    |
| -------------------- | ------------------------- |
| Parking available    | Purple P                  |
| No parking available | Red P                     |
| Selected garage      | Deep purple highlighted P |
| User location        | Blue location indicator   |
| Recommended garage   | Optional special outline  |

Full garages may remain visible but must not allow invalid booking.

### 13.3 Garage popup

When a customer clicks a parking marker, display a popup on web or a bottom sheet on mobile.

![DDPL Royal Vista – Redefining Luxury Living in Bashundhara R/A, Dhaka | Doyel Development Properties Ltd.
 || Doyel Development Properties Ltd.](https://images.openai.com/static-rsc-4/0MvF5qit6P4e0iCTyE26VNEcNz-prRW9JR5cLFTMzxt0RyNrgqlQcUKY0ZsqeCVvTrJMv8KZBwKz3RsvqoE85MPEIDQ_zntj-EBElPCOwI74y4XLgZ_oS54x5VqPVS6MKqctIXWiLSCOhXp5P9J377ct3A5mEDXxO6NsUf3TNHOMq0l0Nzkdk5tvA1enLQ8Q?purpose=fullsize)

> **Abir Home Parking** · ৳45/hr  
> 445, Matikata, Dhaka  
> ● 2 available spots · ★ 4.5 (8 reviews)  
> 1.2 km away · Open 6:00 AM – 11:30 PM  
> CCTV · Covered  
> **[Book Now]**

*Illustrative popup with sample data.*

#### Popup content

- Garage image
- Garage name
- Address
- Distance
- Hourly price
- Rating
- Review count
- Available parking spaces
- Operating hours
- Selected amenities
- Book Now button
- View Details button

### 13.4 Current location detection

#### Flow

- User opens the map.
- Application requests location permission.
- User grants permission.
- Application retrieves coordinates.
- Map centers around the user.
- Nearby garages are identified.
- User location marker is displayed.

#### Permission denied

- Do not block the entire application.
- Allow manual location selection.
- Allow address-based search.
- Display a helpful message.
- Do not repeatedly request permission without user action.

#### Privacy

- Do not continuously track location unless required and authorized.
- Avoid storing customer coordinates unnecessarily.
- Do not share customer location with garage owners unless a specific approved feature requires it.

### 13.5 Nearby garage discovery

The system initially recommends garages within a configurable radius.

Suggested default:

- 5 km for nearby discovery.
- Allow larger or smaller search radius later.

The distance calculated using Haversine represents approximate straight-line distance, not actual driving distance.

### 13.6 Map performance

- Fetch only relevant fields.
- Avoid loading unnecessary garage records.
- Use bounding-box or geographic filtering.
- Cluster markers when density increases.
- Cache map-related data where appropriate.
- Provide loading indicators.
- Handle missing or invalid coordinates.
- Refresh availability when the user requests it or when updates are received.

## 14. Parking Lagbe Recommendation System

The recommendation system will help customers quickly identify the most suitable parking.

### 14.1 Recommendation categories

#### Nearest parking

Rank eligible garages by distance from the customer.

#### Cheapest parking

Rank eligible garages by total estimated cost for the selected booking period, not just hourly price when different pricing models exist.

#### Best rated parking

Rank garages using rating and review count.

#### Recommended for you

Combine:

- Distance
- Price
- Rating
- Availability

### 14.2 Eligibility filtering

Before ranking, exclude garages that:

- Are inactive.
- Are closed during the requested booking period.
- Do not have sufficient capacity.
- Do not support the selected vehicle type.
- Have invalid location data.
- Are outside the selected search radius.

### 14.3 Distance calculation

Initial implementation:

- Haversine formula.
- Distance measured in kilometers.
- User latitude and longitude compared with garage coordinates.

Future implementation:

- Road network distance.
- Estimated travel time.
- Traffic-aware routing.

### 14.4 Recommended scoring model

Use normalized values so that BDT, kilometers and star ratings do not incorrectly dominate one another.

Suggested initial weights:

| Factor | Weight |
| --- | --- |
| Distance | 50% |
| Price | 30% |
| Rating | 20% |

*Proposed configurable weights, not trained AI parameters.*

#### Example formula

For a higher-is-better score:

$$
\text{Score} = 0.5D + 0.3P + 0.2R
$$

Where:

- $D$ = normalized distance desirability
- $P$ = normalized price desirability
- $R$ = normalized rating

The system must define consistent normalization and tie-breaking rules.

#### Special cases

- Unrated garages should not automatically be treated as poor quality.
- Equal prices should not cause division-by-zero errors.
- Ratings with very few reviews should be handled carefully.
- Full garages should not appear as bookable recommendations.
- Recommendation weights should be configurable.

### 14.5 Recommendation UI

Suggested section title:

Recommended Parking

Suggested cards:

- Nearest
- Cheapest
- Best rated
- Best overall match

Each card should display:

- Garage name
- Distance
- Price
- Rating
- Availability
- Reason for recommendation

Example:

- Nearest — 0.4 km away
- Cheapest — ৳30/hour
- Best rated — 4.8 stars

### 14.6 Future intelligence

- Personalized recommendations.
- Historical booking preferences.
- Frequently visited areas.
- Time-based demand patterns.
- Weather-aware covered parking recommendations.
- Estimated travel time.
- Predictive availability.

The MVP should be described as a rule-based smart recommendation system, not machine learning or AI unless those methods are actually implemented.

## 15. Booking Management System

### 15.1 Booking objective

Allow customers to reserve available parking for a specified period while preventing double booking and exceeding garage capacity.

### 15.2 Booking form

Required information:

- Garage
- Start date and time
- End date and time
- Vehicle, if vehicle management is enabled
- Hourly rate
- Booking duration
- Total amount
- Payment deadline

### 15.3 Booking validation

The system must verify:

- User is authenticated.
- User is allowed to make bookings.
- Garage is active.
- Garage is open during the requested period.
- Start time is in the future according to the chosen policy.
- End time is after start time.
- Requested duration is valid.
- Parking capacity is available for the entire period.
- Price is calculated by the backend.
- The booking does not violate existing reservation constraints.

### 15.4 Booking price calculation

Example:

- Hourly price: ৳45
- Duration: 3 hours
- Total: ৳135

$$
\text{Total} = \text{Hourly Rate} \times \text{Billable Duration}
$$

#### Proposed billing policy

The team must choose and document one policy:

- Exact duration billing, or
- Round up to the nearest hour, or
- Round up to a fixed interval such as 30 minutes.

Recommended MVP decision: Round up to the nearest hour for simpler pricing, clearly displayed before confirmation.

Example:

| Actual duration    | Billable duration |
| ------------------ | ----------------- |
| 1 hour             | 1 hour            |
| 1 hour 15 minutes  | 2 hours           |
| 2 hours 30 minutes | 3 hours           |

If exact billing is preferred, use fixed-precision calculations and display the result consistently.

### 15.5 Booking status lifecycle

Figure 3: Proposed booking state transitions.

#### Booking statuses

| Status          | Meaning                                            |
| --------------- | -------------------------------------------------- |
| pending_payment | Capacity temporarily reserved, payment incomplete  |
| confirmed       | Payment verified and reservation confirmed         |
| in_progress     | Current time is within booking period              |
| completed       | Booking period ended successfully                  |
| cancelled       | Cancelled by customer or authorized process        |
| expired         | Payment deadline passed without successful payment |

#### Payment statuses

| Status             | Meaning                     |
| ------------------ | --------------------------- |
| pending            | Payment not completed       |
| paid               | Verified successful payment |
| failed             | Payment failed              |
| refunded           | Payment returned            |
| partially_refunded | Partial amount returned     |

Booking status and payment status must remain separate.

### 15.6 Preventing double booking

This is a critical requirement.

The frontend must not be responsible for ensuring capacity.

The backend must:

- Check overlapping reservations.
- Consider garage total capacity.
- Use database transactions or locking.
- Reject conflicting reservations.
- Prevent simultaneous requests from reserving the last available space twice.
- Release capacity when bookings expire, complete or are cancelled.

#### Example

Garage capacity: 2 spaces.

| Time        | Existing bookings | New booking allowed? |
| ----------- | ----------------- | -------------------- |
| 10:00–11:00 | 0                 | Yes                  |
| 11:00–12:00 | 1                 | Yes                  |
| 12:00–13:00 | 2                 | No                   |
| 13:00–14:00 | 1                 | Yes                  |

### 15.7 Availability calculation

Do not rely exclusively on manually incrementing or decrementing `available_spaces`.

Recommended logic:

$$
\text{Available} = \text{Total Spaces} - \text{Overlapping Active Reservations}
$$

The calculation must consider the requested time interval and all capacity-consuming bookings.

#### Capacity-consuming bookings

- Pending-payment bookings before expiration.
- Confirmed bookings.
- In-progress bookings.

#### Non-capacity-consuming bookings

- Cancelled.
- Expired.
- Completed bookings outside the requested interval.

#### Time overlap condition

Two bookings overlap when:

$$
\text{Existing Start} < \text{Requested End}
$$

and

$$
\text{Existing End} > \text{Requested Start}
$$

Adjacent bookings such as 10:00–11:00 and 11:00–12:00 do not overlap.

#### Important display distinction

- Available now: capacity at the current moment.
- Available for selected time: capacity for the customer's requested interval.

The booking screen must use availability for the selected interval.

### 15.8 Booking confirmation screen

Display:

- Booking ID
- Garage name
- Address
- Start date and time
- End date and time
- Duration
- Total price
- Payment status
- Booking status
- Payment deadline
- Cancellation option
- Navigation or location option where supported

## 16. Payment System

### 16.1 Payment objective

Customers must complete payment before the booking start time or the defined earlier deadline.

### 16.2 Bangladesh-focused payment options

Potential providers:

- bKash
- Nagad
- Rocket
- SSLCommerz
- Other approved local payment gateways

The actual gateway must be selected based on merchant eligibility, integration support, transaction fees, settlement process and applicable requirements.

### 16.3 Payment workflow

- Customer creates reservation.
- Booking enters `pending_payment`.
- System calculates total price.
- System establishes payment deadline.
- Customer initiates payment.
- Customer completes gateway transaction.
- Backend receives or verifies transaction result.
- Payment status becomes `paid`.
- Booking becomes `confirmed`.
- Confirmation is shown to the customer and owner.

### 16.4 Payment security

- Never confirm payment based only on a client-side button.
- Verify payment using the provider's server-side mechanism.
- Store gateway transaction references.
- Validate transaction amount.
- Validate currency.
- Validate booking identity.
- Prevent duplicate processing.
- Use idempotent payment operations.
- Protect secret keys in server-side environment variables.
- Never expose payment secrets in the mobile or web application.

### 16.5 Payment deadline

The original business requirement is:

Payment must be completed before the booking start time.

Recommended configuration:

$$
\text{Payment Deadline} = \text{Booking Start Time}
$$

An optional safety buffer may later be configured, such as 15 or 30 minutes before the booking start.

#### Example

- Booking starts: 10:00 AM
- Payment deadline: 10:00 AM
- No verified payment by deadline: booking expires.

If a safety buffer is enabled, display the earlier deadline clearly.

### 16.6 Late payment handling

If a payment succeeds after the reservation has already expired:

- Do not silently confirm an unavailable booking.
- Verify whether capacity can still be allocated under the defined policy.
- Otherwise initiate refund or manual reconciliation.
- Record the event for audit purposes.

This prevents customers from paying for a parking slot that has already been reassigned.

### 16.7 Development payment mode

During MVP development:

- Use gateway sandbox where available.
- Clearly label test transactions.
- Keep test and production credentials separate.
- Do not simulate payment success in production.
- Test failure, cancellation, timeout and duplicate callback scenarios.

## 17. Cancellation and Automatic Booking Expiration

### 17.1 Customer cancellation

Customers must be able to cancel their own eligible bookings.

#### Cancellation flow

- Open My Bookings.
- Select booking.
- Click Cancel Booking.
- Show confirmation dialog.
- Display applicable refund information.
- Confirm cancellation.
- Update booking status.
- Release reserved capacity.
- Notify relevant parties.
- Initiate refund if applicable.

### 17.2 Cancellation confirmation

The application must ask for confirmation to avoid accidental cancellation.

Example:

> Are you sure you want to cancel this parking reservation?

Display:

- Garage name
- Booking time
- Amount paid
- Applicable refund policy

### 17.3 Cancellation policy

The final business policy requires approval.

A possible starting policy:

| Cancellation timing         | Proposed treatment                |
| --------------------------- | --------------------------------- |
| Before payment              | Cancel without refund requirement |
| After payment, before start | Refund according to policy        |
| After start                 | Restricted or partial refund      |
| After completion            | Cancellation unavailable          |

Do not implement specific refund percentages until approved.

### 17.4 Automatic unpaid booking expiration

The backend must automatically identify bookings that:

- Are still pending payment.
- Have passed the payment deadline.
- Have no verified successful payment.

Then:

- Set booking status to `expired`.
- Record expiration timestamp.
- Release reserved capacity.
- Notify customer if notifications are enabled.

### 17.5 Background processing

Recommended options:

- Supabase scheduled jobs.
- Scheduled PostgreSQL functions.
- Secure server-side scheduled functions.

The expiration process must:

- Run without the application being open.
- Be safe to execute repeatedly.
- Avoid expiring paid bookings.
- Handle payment and expiration races.
- Log failures.

Frontend-only expiration is not acceptable because users may close the application.

### 17.6 Booking completion

When the booking period ends:

- Confirm the booking was eligible for completion.
- Change status to `completed`.
- Release capacity.
- Make the review action available.
- Update dashboard records.
- Notify the customer if appropriate.

### 17.7 Automatic completion

The backend must process eligible bookings when:

- Booking status is confirmed or in progress.
- Payment is verified.
- End time has passed.

The process must be idempotent and safe to rerun.

### 17.8 Parking availability synchronization

After:

- Cancellation
- Expiration
- Completion

The system must immediately make the capacity available for other eligible booking periods.

Recommended approach:

- Derive availability from booking records.
- Avoid duplicate manual space restoration.
- Use Realtime updates or refetching to refresh the interface.
- Treat the database as the source of truth.

## 18. Review and Rating System

### 18.1 Review eligibility

A customer can submit a review only when:

- They own the booking.
- Booking status is `completed`.
- Payment status is `paid`.
- No review already exists for that booking.

### 18.2 Review availability requirement

The Write Review option must remain visible for an eligible completed booking until the customer submits a review.

#### Before review submission

Display:

- Write Review
- Review pending

#### After submission

Display:

- Review submitted
- Submitted rating
- Optional review details

The option must not disappear merely because the booking moved from Active to History.

### 18.3 Review form

Fields:

- Star rating: 1–5, required.
- Comment: optional or required according to final policy.
- Garage name.
- Booking reference.
- Submit button.

#### Review design

> **Rate your parking experience**  
> Abir Home Parking  
> Very good  
> *Tell us about your experience...*  
> **[Submit Review]**

*Illustrative review modal.*

### 18.4 Duplicate review prevention

- Each booking may have at most one review.
- Enforce uniqueness at the database level.
- Disable repeated submission during processing.
- Handle duplicate request errors gracefully.
- Do not rely only on a frontend `review_given` flag.

The existence of a linked review can serve as the source of truth.

### 18.5 Viewing garage reviews

The garage card's View Reviews button must:

- Open a modal on web.
- Open a modal or bottom sheet on mobile.
- Not redirect to a separate page unless the user explicitly chooses detailed navigation.
- Fetch actual reviews from Supabase.
- Display loading, empty and error states.

#### Review popup content

- Garage name
- Average rating
- Total review count
- Star distribution (optional)
- Customer display name
- Individual rating
- Review comment
- Review date
- Close button

### 18.6 Automatic rating calculation

The database must maintain:

- `avg_rating`
- `review_count`

Whenever a review is:

- Inserted
- Updated
- Deleted

The affected garage's rating summary must be recalculated.

If a review is moved between garages through an authorized operation, both old and new garage summaries must be updated.

#### Calculation

$$
\text{Average Rating} = \frac{\text{Sum of ratings}}{\text{Number of reviews}}
$$

Display example:

- 4.5
- 4.5 (12 reviews)

#### No-review state

- Average rating: null or 0 according to schema convention.
- Review count: 0.
- UI label: No reviews yet.

Do not show a fake five-star rating.

### 18.7 Rating integrity

- Rating must be between 1 and 5.
- Review must be associated with a real eligible booking.
- Customer cannot review another user's booking.
- Owners cannot create reviews on behalf of customers.
- Database policies must enforce eligibility.
- Aggregate ratings should update transactionally.

## 19. Dashboard Requirements

### 19.1 Customer dashboard

#### Main sections

- Welcome header
- Search parking
- Nearby garages
- Recommended garages
- Active bookings
- Booking history
- Pending reviews
- Profile settings

#### Suggested customer dashboard design

![Medium](https://images.openai.com/static-rsc-4/O7WT87bySVglnXLAoD9Dzb8oOv5GQXDn6oH8xtKJg_b4v150Y7uz3G8GwuD2obGRde_JDP5rEnIxZq48ZfsCzG0brX0REFfOvZhJ4XaRtILHRStbul5VeBdDStDFE6qczKWHEt4ewIf4NnpRwY-K2dhWcrmUkoxEJDmRgRm2HML1ZfXa9utamhf6vYjmoY8S?purpose=fullsize)

![Parking Mobile App Exploration by Zaini Achmad® for Vektora on Dribbble](https://images.openai.com/static-rsc-4/vqLRl8XuD4NsQFYjF4ropeMZiZpK3KcTucGA02hkkd1t6kXCkfQ9zUsWGb1lkjv9rTCwgt2w2Ulrr3bN4Ep_r3Z_ayXw6bepinul2MJ1soIREafXfZb33m_zBkAw16vkDXAnWhqxw8cwEBogL9-9Nl9g_F8oPKpYdq44pg-ephRuUxOavEQSJBOXMMyNG3rr?purpose=fullsize)

![Quik Parc | Parking Mobile App | React Native Expo Template by codeforge0](https://images.openai.com/static-rsc-4/25-9oLKSp2H2s1H3BNalySIs5bqvbuGPCrzZirIsI2is7q52U4BPisnyi8z-UXPyo6nkOt07-DkAT0TZJYRnARfPwhBsvC2TfbYxSJaTKPkR0YonPY8v5HyiFWYlTQvznAvJh7x0eQQqVr5KDv7crqfE4r2CbySVkiPR75kYv-c_sSI5eE5CCrck4vOwbSnj?purpose=fullsize)

![Car parking mobile app Design UI UX by Maweza@Ridi on Dribbble](https://images.openai.com/static-rsc-4/xcyYc4lshA6yoPHhwu9kB60EaS8FBn-dzp13RLcl3DOlWTmpS7J40ZFj03TVykwE23xfR9FOGjerzGjx4DwJeA7O02pT2UJyWfotZQAjjCXwqt52YG8wlGpeija1VYKkytOt4-YA3GSe6i_uFzhYmYEL9NnTMseNJ2P7YZC-B6FQl5GLK-PJ9PPLeEhrbh1s?purpose=fullsize)

![The UAE Parking Apps System - DXB APPS](https://images.openai.com/static-rsc-4/9ozYf51eGhTg9zQSWqKTHw_vcOnuXE5pnn73EIIkS-aPQxfTO6Mp0IlsfubpSQG6qw4YtEWEa5cO5QvxrOOF-iswDbD8lqwWAFW8Q_1zFUVBuuXfsxDeUo09z7RUSYcGI3pyjVlpeXhiblgHTtNWSC2W1nZr3XmXMUpvH1iqFKj1OPR6uPjo1YQeqIf4iXYR?purpose=fullsize)

![Parking UI designs, themes, templates and downloadable graphic elements on Dribbble](https://images.openai.com/static-rsc-4/jvXS0P4jnFb6X2C_qbj907XAVFOlNAFPucS68Rp29SvcwdOOc6CAz5XfWJoi0xhihNhj0eTw_Tzu7IIU1QTz982i-MaAgoXreB_FO7mU0cClKo04Dl_Hr3bAPR6Xwit7t7X7GNdU-vJE-OrdLlK2FHsmpAZ_O3RxLjt2qb0WwV89crJ3toVhbkuz6ySjqlzm?purpose=fullsize)

![Parking Mobile App Exploration by Zaini Achmad® for Vektora on Dribbble](https://images.openai.com/static-rsc-4/9UOybGMRmjiBNjuBnB9kAU-Opc11l11e8TgmlAh0GEycKuc7oeY1LutQcrKt5Nu-bEUzNGjUK6O0nydfMj9Pug9HGH8Wtm4BTdmTlvJPSI32tW6Rf2ryZ9Iu4qwRU_Y_DKWc8I3TbNMU97h9lL0UffhQyZLkRqd7RF7dFRDoFjp3aTivU1fMX_Z3VyN_XeD9?purpose=fullsize)

![Car Parking App by Rupendesign on Dribbble](https://images.openai.com/static-rsc-4/S0L8q_p28S1N1H7TXNXdYGSdhwfhL7H6tsZGYBjMfbBc5e4Gi7SqIekfUQxYsrw5vvgntS9vm1KYKoS6R436VIePsM5kNJkstnDUnOov7L3TmJpfcmVNyb5JPsP9Sf03MtD_ivmbVtffUHXgk-t5-vKXKM366mFAW9VENb6yvMAB2umOmtRVCjscnAvJn1-d?purpose=fullsize)

![Parking App UI Design (5) | Images :: Behance](https://images.openai.com/static-rsc-4/GjnT_CPDd2PVcgHcea2EHJfmcp6oLddmdcdJe1K118IGoZACibetkjhvZfvMr_1GrrT6YN0VK-Bc2pHVn74Cn35JUXLRc5aHHknA92Lj-My63v0BNLAKWYvUSmuqCmHRjlosayoBiIwmYuIxVQFTD73j_qEdjwXynDxcIVP4a4qhjkw-jkdMA8hyL0WL0S_l?purpose=fullsize)

![SPARK, Parking Lagbe, Reservation & Urban Mobility](https://images.openai.com/static-rsc-4/7Ql0JLs_LvshCg_qhGYk6rwZBrFvjZnsDg6Lq7zxSQRXjM59qhl9DebJ8otDp4IfoDBQV-dPh4FwdGr1jdIIKooiTIZ2O600mF6t0pBkdwUgpAS1l8tJ1qdYYDAibdLIkx-qq0nZNcwRh1QotDCOue9BmO2AgpDbEXhMtZvJM0rwH1mixCRtmI0QSwVpOUYQ?purpose=fullsize)

![Parking Lagbe designs, themes, templates and downloadable graphic elements on Dribbble](https://images.openai.com/static-rsc-4/krlapRiMNraoIpfagvZGBaAqnB6VPFTVooFOgdnCtD9sk5cg6Q947_WlTRPv2u7jHRv89_BexZeRxtNoek-3CRC1uaR0MnpeNNes90K_K6vYzbg8sHK4JpKMQddkUFrwQFI70HBOkOwDk6_G2oZvAdNARugmDzDAXI0Od9mb631VnRCDVGpQzOvgpI66mwyV?purpose=fullsize)

![Parkir - Parking Booking React Native CLI App Ui Kit by lalaweb99 | CodeCanyon](https://images.openai.com/static-rsc-4/a10tX42QsXRBy4BNVq0KhzhBIpwugaugxXweXgg0aV6ZPjuh8OfebXwsT5cSsUkuDq6chCJguvI1WmEviTU0-_Kle92jhXIR7tlXIX1NxPzrxaqcAAR_ylzUd0IbFiKqyybZfWp9o9NXSlUeNcA1x_AN4upzykQP4dhPtdR1W37tBaoGuvSUwChyd-Mlm0N8?purpose=fullsize)

![Car Parking Zone App by Anas Sandhu on Dribbble](https://images.openai.com/static-rsc-4/EP_Cl3OypiifhHcF10_gRiKaib-NIWHqlQ8bp3w-vEuOq-TLXwyV2NxXmEpkzN9EyzgCX0l0SCJLSnkyghHuz5pOtrOsXnQTLx8ievbjAlbYbBOqc3fmtcwTGqFa-oM08l7xYQjE_or1ZIRXkDm4blVdAKHnCBK19zBhlI_vLXVuxv0KrBbz3HtYzocvd5Tk?purpose=fullsize)

![UI/UX Design Challenge — Itemku. Penggemar gim online terus meningkat… | by Rapid | Medium](https://images.openai.com/static-rsc-4/CTTpbXqssTNHm23N45PenmR8qzHLad3nsdZ8K93IHL-M05ETCEl0oCIzeIrJ8wvWX9rSQOeyOvytbz2tnqh_LtFV7wumXooKk6pFxW7H3JRB9KrLwk3TgboLzz5Z94oGjFfgCeTTsTdo1OzHMfMF2SB3yQIkduLhP__8-hnoXCP6IEmv_48I6gVH7wPeHtvM?purpose=fullsize)

![Flex Park - Smart Office Parking Management](https://images.openai.com/static-rsc-4/Zx0X_eliVlDQVYdedom4wNbK5IVv-Xt8SLpMMHTfVGckcB34LPgpyyj2aLQ2aQ3m95FRREZttNqaA6xuJ7sra-IoXEtlxgemo39M-EDF23pEDx9eISGArNrZYH07EPjfuxaOBvrRZeXTLHJFpEyrj25nCXywIWpergDUD8Qeww8E6MIThxNIxqfo3heIQjva?purpose=fullsize)

![Parking App :: Behance](https://images.openai.com/static-rsc-4/Eag3E6VLJMQxhKGOeEowgCbgDQt4i3WQLn_FFEdtwLtycxVF-EE7hX5MncHyTARBORN8j_xgy14HzPZdacooN6wpfMGU6l2N98o8iQyG3wOTJcDY4er2z8nUCDDWYudUkgxYnKnFi6RNO8uzZvjwOmWFNSh6NDmbokwg8xMbBklYv8N-tBlJzFeypVAKgovy?purpose=fullsize)

![Neo Brutalism App design by David Adeola on Dribbble](https://images.openai.com/static-rsc-4/0_Q7dj2WeGPCiVVNUSeXAV1H-0KDa_CJSBd2_T47II3jNS2oFiAXtXHvYMNbfXp-Z6RNUFWUCcLgbaCH6v-Vgx0o906qugQqoYuM87z7E7h2Bx9J3puWVB9PIYO-Uo5Fg0aUVATlC_VJk8rqqCY5FRWz_xuif5ej5l6zXu_NCpGiHXNx54bDq-ookjZAUESy?purpose=fullsize)

### 19.2 Customer dashboard cards

| Card               | Purpose                            |
| ------------------ | ---------------------------------- |
| Active bookings    | Current and upcoming bookings      |
| Pending payments   | Reservations awaiting payment      |
| Completed bookings | Past parking usage                 |
| Pending reviews    | Completed bookings without reviews |

### 19.3 My Bookings page

Tabs:

- All
- Pending payment
- Confirmed
- Active
- Completed
- Cancelled
- Expired

#### Each booking card displays

- Garage image
- Garage name
- Booking ID
- Start and end time
- Total price
- Booking status
- Payment status
- Available actions

#### Available actions by status

| Booking status        | Actions                  |
| --------------------- | ------------------------ |
| Pending payment       | Pay, Cancel              |
| Confirmed             | View, Cancel             |
| In progress           | View details             |
| Completed, unreviewed | Write Review             |
| Completed, reviewed   | View Review              |
| Cancelled             | View details             |
| Expired               | View details, Book again |

### 19.4 Owner dashboard

#### Main sections

- Total garages
- Active garages
- Total bookings
- Upcoming bookings
- Completed bookings
- Earnings summary
- Garage management
- Recent reviews

#### Owner dashboard design direction

![Parky - Parking Lagbe Management System by Faizal Abdul Hakim on Dribbble](https://images.openai.com/static-rsc-4/r86d9hEy3DMcZpWavakRwBLRA1XUWJYAvSg1oMJR2DSk2mVKB7eY4ME2jVZ__alHLKj-raLnpc4A0P61XTQC-m0acy2nSXlgkLiWpgYfoyQtBJQj_TZE9yG9kqd3h6XQozztOby4FuABDRgEOSCYgjGoO997PtnAtl7SGFLfjIRwkzGiCiTuiFxNndEH47M5?purpose=fullsize)

![Parkiza — Desktop by Rasa Design Team 🇺🇦 on Dribbble](https://images.openai.com/static-rsc-4/ihcOkyHj5-yfnw2OHHY4_j14_3uKetqH4rPm3TlNyzbT-TVaK0w9QsvRCR2nUt1H2Q1pR5reCx8fttjjdf4JOq4EikWGyJxjdBTuEdbQrrC350cC7d2s3RPcVuwxYU4lh-vQVyKWA4buiWNz_NO-xF1enubc8FxGzQZy6vdcCicv6m_wHcKIh92izcq2HuQG?purpose=fullsize)

![Parking Management Platform :: Behance](https://images.openai.com/static-rsc-4/rw_CcYFtwVsXKZx2JgTjI9_UvuWokqmLJFmdjuLzv_NwCn6OfV9r7n42-0XfgUBwyQwxe9DjVhn11-KPBO-TAYStzagqKpnJHMb3_gOz2891Nffy6Z97uDqYz5XcGusv_-xxvsqibkpdMm_2TKoKuUd1M1d8PLHzDNaGCr6lmIHCVeG9oesPaI6CRfsBvQJc?purpose=fullsize)

![Parkora - Dashboard Parking Management System by Vektora UIUX for Vektora on Dribbble](https://images.openai.com/static-rsc-4/syCU-tLcpZsLWxvk2a8gKA7H19cX7PblT7ohxTl2EY0oBRtycuVqwI8HX3vzcfet67iDc9X3YwGtvuCA9kZwCq5q7hC6PtYwEtBbgY_xb9arbg0xTssQMU1Id6rdji7T4Pk7uFws8ilCDazEDHN2_0Ur-Nkqld63lfJ49IQTLp5qGlS1cLiDS6-YW5TGE5D9?purpose=fullsize)

![Reptéri parkoló ügyviteli rendszer | ParkMotion](https://images.openai.com/static-rsc-4/dj-9wOJugMcyS0JFcNm-2G95e45RzurARQq5lMZLDA0rJlzDugSQO5d-hnDQ52q0RHxDCpNRZOJZUldNEl9pGA8PppPJyhYWuwB042Ev1OiTRMJkcqeH2lJeQk4QL-IGka0lk734U1IGROHEfnoKtmRvb87PX-IsIFH4cBwzPvZ4tQura5c5D_XSxl0QslQw?purpose=fullsize)

![Parking Dashboard Ui Design Projects :: Photos, videos, logos, illustrations and branding :: Behance](https://images.openai.com/static-rsc-4/I85c4m2ybPWiWsnBgZdcWHRlaWZRmH4fcGQDyt86Lm4W10EpZygcR8HwZBs8ILo5v0eDCKu3FBQsx-eGw7AaEXGeJ1YvMp7fzwmUviX0gxMc9mrZ6ssTGkkccAZLRUIGTLuPoXqiMBYnF0bB0jxvGG56okF1Pp281ImAZFo5OOAMhd81oFKOKrHSrg-JtGHX?purpose=fullsize)

![Administra tu Estacionamiento Online - AdminParking](https://images.openai.com/static-rsc-4/vJaA8-1eaBk2yG__n3f5KrMwez5u-2Go_HVLfBc7zQSxXfKSfANOj3JG1N8P_AtAr-jBzDAf6gB4a6CCv3cERtJF5QnIQG8cg9XGbv7R9Asx_mINKOlVRDBiiC3iqwBvmdWRzYaZ3KVkaFqTfJN4AnRuw48_A096XV4TlnCVHxoCHNEsCTpqkDfNyFtgzQei?purpose=fullsize)

![Property Management Dashboard for Modern Landlords by Nitin Gond on Dribbble](https://images.openai.com/static-rsc-4/kOJ1CATuw98mqj_VOAZQA0ZJ4bg1IZu7LsGOHzxRg3QDI_-WNvrPg4HF9sw2SClmDCqCJgvhe2Yl6rOvjjx3MPY2vlY_JACmQ9lld2RTH55eWRZen6NnNHp3Ir8gZk7RLpIis3DYCilKpw9D90-1ANHhUEnNcyJNoepaKydgjOkVJgJKRFE5DDNEbmGLFqSP?purpose=fullsize)

![Property Listing — Real Estate Dashboard (B2B SaaS) by Rakib Kowshar  for Delisas: UX/UI & SaaS Agency on Dribbble](https://images.openai.com/static-rsc-4/epo7gDK9B0qde4Mt924yJXgBlr9KwIBjueqImyvKzE95eJ89TparNgub0-6Poh45IxSviCM6Q3lYhIruI8hL7du1ELwA9LfFHtfviV8wy42FySrUufh6lpQNKtRO1LTyPSqbR_kcHQf8O6Vbj2WTT4GbRX0OrpX_H4WbT1XeQo2FBwlZNnGWRvpiHbcnc5_8?purpose=fullsize)

![On-Demand Admin Dashboard UI | SaaS Platform by FYNTIX on Dribbble](https://images.openai.com/static-rsc-4/19sRRWCT2gVeqr2owt2PWo-TIXFIHEA1w3wRzphC7kyVjPddvCuO2tayac0x2jFnbR2B37V_PS8d-gWS12Df7P1tYXkzlnXmAEksGRCQ_K5G2dKXy_-HW_r-hZkreMie9AfJPyDKVtjgjycuo9QwGCIT1gnLMtNTt4WI9D5Py7g7qNZvsVGC1SfD8JXil_6J?purpose=fullsize)

![Modern Property Analytics Dashboard by Md Asib Iquebal on Dribbble](https://images.openai.com/static-rsc-4/zAMHhBWWkFgFCutHHVhUmYCCg8D1qJ0LYm99u8sl5WJKZAAojtauE3mDZNrJvNR6LA6PhBUWt_rCxCkid1_p32QPKN_uV6CXGxFepfT8SjrxBMr1119_fLACB4Sg6PLIytwqq2sKYaAKL7WICfNk257KblUkjYABYIGfcVH1b5T7fiUd5SiwF05d1oyk5XHv?purpose=fullsize)

![Mr. Props | #1 Property Management Operating System](https://images.openai.com/static-rsc-4/ZmdgPfPWobYqgM4m98j3KxxLtcq4q4VKv_8m8h89Lbeh8kG0xIxcFVSQYULk7DfrS9QNSXNq0VSp-IZauhXVk1mbdTFv3Yht66CvD9dIE6yR_ePsK7t0_CUkfUQNIONUFLMPArJwY0d0P-tqzk5hJnzD49marzsIuK8C40g-gWjdIcFcrTY0CDwhi23k4oSu?purpose=fullsize)

### 19.5 Owner statistics

Recommended metrics:

- Total listed garages
- Total parking capacity
- Current available spaces
- Upcoming bookings
- Active bookings
- Completed bookings
- Total verified earnings
- Pending settlement
- Average garage rating

Earnings must be based on verified transactions and the approved commission and settlement model.

### 19.6 Owner garage management

Each garage card should include:

- Image
- Name
- Address
- Hourly price
- Total spaces
- Current availability
- Operating hours
- Rating
- Review count
- Open/closed status
- Edit button
- Manage bookings button
- View reviews button
- Activate/deactivate option

### 19.7 Owner booking management

The owner should be able to view:

- Customer display information
- Vehicle information where authorized
- Garage name
- Booking period
- Payment status
- Booking status
- Expected earnings

Owners must not be able to access unrelated garages or bookings.

### 19.8 Admin dashboard — future or controlled release

Suggested metrics:

- Registered customers
- Registered owners
- Total garages
- Active garages
- Total bookings
- Completed bookings
- Verified payments
- Reported issues
- Platform revenue
- Garage distribution by area

## 20. Database Design

### 20.1 Database overview

The database will use PostgreSQL through Supabase.

#### Core entities

- `profiles`
- `garages`
- `vehicles`
- `bookings`
- `payments`
- `reviews`
- `notifications`

#### Supporting entities

- `garage_images`
- `amenities`
- `garage_amenities`
- `booking_status_history`
- `payment_events`

The supporting tables may be introduced incrementally.

### 20.2 Entity relationship diagram

Illustrative relationships. Final foreign keys and delete behavior must be defined in migrations.

### 20.3 Table: `profiles`

Stores application-level user information linked to Supabase Auth.

| Column     | Type         | Constraint                  |
| ---------- | ------------ | --------------------------- |
| id         | UUID         | PK, references auth.users   |
| full_name  | TEXT         | Required                    |
| email      | TEXT         | Optional synchronized field |
| phone      | TEXT         | Optional                    |
| role       | TEXT or ENUM | user / owner / admin        |
| avatar_url | TEXT         | Nullable                    |
| is_active  | BOOLEAN      | Default true                |
| created_at | TIMESTAMPTZ  | Default now                 |
| updated_at | TIMESTAMPTZ  | Default now                 |

#### Rules

- Auth identity and profile identity must match.
- Role values must be restricted.
- Administrative role must never be self-assigned.
- Profile creation should be automated securely.
- User deletion must follow defined retention rules.

### 20.4 Table: `garages`

Stores garage listing information.

| Column         | Type             | Constraint                     |
| -------------- | ---------------- | ------------------------------ |
| id             | UUID             | Primary key                    |
| owner_id       | UUID             | FK profiles.id                 |
| name           | TEXT             | Required                       |
| address        | TEXT             | Required                       |
| division       | TEXT             | Nullable                       |
| district       | TEXT             | Required                       |
| area           | TEXT             | Required                       |
| landmark       | TEXT             | Nullable                       |
| postal_code    | TEXT             | Nullable                       |
| latitude       | DOUBLE PRECISION | Valid coordinate               |
| longitude      | DOUBLE PRECISION | Valid coordinate               |
| price_per_hour | NUMERIC(10,2)    | Greater than zero              |
| total_spaces   | INTEGER          | At least 1                     |
| vehicle_type   | TEXT             | Supported type                 |
| open_time      | TIME             | Required                       |
| close_time     | TIME             | Required                       |
| description    | TEXT             | Optional                       |
| image_url      | TEXT             | Nullable if using images table |
| is_active      | BOOLEAN          | Default true                   |
| avg_rating     | NUMERIC(3,2)     | Default 0                      |
| review_count   | INTEGER          | Default 0                      |
| created_at     | TIMESTAMPTZ      | Default now                    |
| updated_at     | TIMESTAMPTZ      | Default now                    |

#### Coordinate validation

- Latitude between -90 and 90.
- Longitude between -180 and 180.
- Application-level Bangladesh location restrictions may be added if needed.

#### Capacity design

`total_spaces` is the physical or configured capacity.

A stored `available_spaces` field is not required when availability is derived from booking periods. If the existing schema already includes it, the team should decide whether to migrate it into a computed or cached representation.

### 20.5 Table: `vehicles`

| Column              | Type        | Constraint     |
| ------------------- | ----------- | -------------- |
| id                  | UUID        | Primary key    |
| user_id             | UUID        | FK profiles.id |
| vehicle_type        | TEXT        | Required       |
| brand               | TEXT        | Nullable       |
| model               | TEXT        | Nullable       |
| registration_number | TEXT        | Required       |
| color               | TEXT        | Nullable       |
| created_at          | TIMESTAMPTZ | Default now    |

#### Rules

- Only the owner can manage their vehicle.
- Registration information should not be publicly exposed.
- Duplicate vehicle records should be handled appropriately.

### 20.6 Table: `bookings`

| Column              | Type          | Constraint              |
| ------------------- | ------------- | ----------------------- |
| id                  | UUID          | Primary key             |
| user_id             | UUID          | FK profiles.id          |
| garage_id           | UUID          | FK garages.id           |
| vehicle_id          | UUID          | Nullable FK vehicles.id |
| start_time          | TIMESTAMPTZ   | Required                |
| end_time            | TIMESTAMPTZ   | Greater than start      |
| hourly_rate         | NUMERIC(10,2) | Price snapshot          |
| billable_hours      | NUMERIC(10,2) | Valid duration          |
| total_price         | NUMERIC(10,2) | Nonnegative             |
| currency            | TEXT          | Default BDT             |
| status              | TEXT or ENUM  | Booking status          |
| payment_status      | TEXT or ENUM  | Payment status          |
| payment_deadline    | TIMESTAMPTZ   | Required                |
| cancelled_at        | TIMESTAMPTZ   | Nullable                |
| expired_at          | TIMESTAMPTZ   | Nullable                |
| completed_at        | TIMESTAMPTZ   | Nullable                |
| cancellation_reason | TEXT          | Nullable                |
| created_at          | TIMESTAMPTZ   | Default now             |
| updated_at          | TIMESTAMPTZ   | Default now             |

#### Important booking rules

- Store timestamps with time zone.
- Store the price at booking time.
- Future garage price changes must not change existing booking totals.
- Payment deadline must be valid.
- Status transitions must be controlled.
- Booking creation must be atomic with capacity validation.

### 20.7 Table: `payments`

| Column            | Type          | Constraint              |
| ----------------- | ------------- | ----------------------- |
| id                | UUID          | Primary key             |
| booking_id        | UUID          | FK bookings.id          |
| user_id           | UUID          | FK profiles.id          |
| provider          | TEXT          | Payment provider        |
| gateway_reference | TEXT          | Unique where applicable |
| amount            | NUMERIC(10,2) | Required                |
| currency          | TEXT          | BDT                     |
| status            | TEXT          | Payment status          |
| paid_at           | TIMESTAMPTZ   | Nullable                |
| refunded_amount   | NUMERIC(10,2) | Default 0               |
| created_at        | TIMESTAMPTZ   | Default now             |
| updated_at        | TIMESTAMPTZ   | Default now             |

Multiple payment attempts may exist for a booking, but successful settlement must not be counted twice.

### 20.8 Table: `reviews`

| Column     | Type        | Constraint            |
| ---------- | ----------- | --------------------- |
| id         | UUID        | Primary key           |
| booking_id | UUID        | Unique FK bookings.id |
| garage_id  | UUID        | FK garages.id         |
| user_id    | UUID        | FK profiles.id        |
| rating     | INTEGER     | Between 1 and 5       |
| comment    | TEXT        | Nullable              |
| created_at | TIMESTAMPTZ | Default now           |
| updated_at | TIMESTAMPTZ | Default now           |

#### Rules

- One review per booking.
- Review user must own the booking.
- Review garage must match the booking garage.
- Booking must be completed.
- Payment must be verified.
- Rating aggregate must update automatically.

### 20.9 Table: `amenities`

| Column    | Type    | Constraint   |
| --------- | ------- | ------------ |
| id        | UUID    | Primary key  |
| name      | TEXT    | Unique       |
| icon      | TEXT    | Nullable     |
| is_active | BOOLEAN | Default true |

### 20.10 Table: `garage_amenities`

| Column     | Type | Constraint      |
| ---------- | ---- | --------------- |
| garage_id  | UUID | FK garages.id   |
| amenity_id | UUID | FK amenities.id |

Use a composite unique key to prevent duplicate amenities for a garage.

#### Alternative

The current project may already use a text array for amenities. This is acceptable for an early MVP, but a normalized amenities table is preferable for consistent filtering and management.

### 20.11 Table: `garage_images`

| Column       | Type        | Constraint    |
| ------------ | ----------- | ------------- |
| id           | UUID        | Primary key   |
| garage_id    | UUID        | FK garages.id |
| image_url    | TEXT        | Required      |
| storage_path | TEXT        | Required      |
| is_primary   | BOOLEAN     | Default false |
| sort_order   | INTEGER     | Default 0     |
| created_at   | TIMESTAMPTZ | Default now   |

For MVP, one primary image may be sufficient.

### 20.12 Table: `notifications`

| Column       | Type        | Constraint            |
| ------------ | ----------- | --------------------- |
| id           | UUID        | Primary key           |
| user_id      | UUID        | FK profiles.id        |
| title        | TEXT        | Required              |
| message      | TEXT        | Required              |
| type         | TEXT        | Notification category |
| reference_id | UUID        | Nullable              |
| is_read      | BOOLEAN     | Default false         |
| created_at   | TIMESTAMPTZ | Default now           |

### 20.13 Table: `booking_status_history`

Recommended for auditing.

| Column          | Type        | Constraint          |
| --------------- | ----------- | ------------------- |
| id              | UUID        | Primary key         |
| booking_id      | UUID        | FK bookings.id      |
| previous_status | TEXT        | Nullable            |
| new_status      | TEXT        | Required            |
| changed_by      | UUID        | Nullable for system |
| reason          | TEXT        | Nullable            |
| created_at      | TIMESTAMPTZ | Default now         |

### 20.14 Database relationships

| Relationship            | Cardinality          |
| ----------------------- | -------------------- |
| Profile → Garages       | One-to-many          |
| Profile → Vehicles      | One-to-many          |
| Profile → Bookings      | One-to-many          |
| Garage → Bookings       | One-to-many          |
| Vehicle → Bookings      | One-to-many          |
| Booking → Review        | One-to-zero-or-one   |
| Booking → Payments      | One-to-many attempts |
| Garage → Amenities      | Many-to-many         |
| Garage → Images         | One-to-many          |
| Profile → Notifications | One-to-many          |

### 20.15 Required indexes

Recommended indexes:

- `garages.owner_id`
- `garages.is_active`
- `garages.latitude`, `garages.longitude` or a geographic index
- `bookings.garage_id`
- `bookings.user_id`
- `bookings.start_time`, `bookings.end_time`
- `bookings.status`
- `bookings.payment_deadline`
- `reviews.garage_id`
- `reviews.booking_id` unique
- `payments.gateway_reference` unique where applicable
- `notifications.user_id`, `notifications.is_read`

Indexes should be selected based on actual query patterns.

### 20.16 Database constraints

The database must enforce:

- Valid roles.
- Positive garage price.
- Positive capacity.
- Valid coordinates.
- Valid booking time range.
- Valid rating range.
- Unique review per booking.
- Consistent payment currency.
- Valid status transitions.
- Ownership relationships.
- No duplicate payment processing.
- Capacity protection under concurrent bookings.

## 21. API and Backend Requirements

The mobile and web applications should communicate with the shared Supabase backend.

### 21.1 Authentication operations

| Operation        | Purpose                   |
| ---------------- | ------------------------- |
| Sign up          | Create account            |
| Sign in          | Authenticate              |
| Sign out         | End session               |
| Get current user | Identify session          |
| Get profile      | Retrieve role and profile |
| Update profile   | Edit profile              |
| Reset password   | Recover account           |

### 21.2 Garage operations

| Operation          | Purpose               |
| ------------------ | --------------------- |
| Get garages        | Fetch listings        |
| Get garage by ID   | Fetch details         |
| Create garage      | Owner listing         |
| Update garage      | Edit listing          |
| Archive garage     | Disable listing       |
| Get nearby garages | Location-based search |
| Get garage reviews | Fetch review details  |
| Get availability   | Time-based capacity   |

### 21.3 Booking operations

| Operation             | Purpose                     |
| --------------------- | --------------------------- |
| Create booking        | Validate and reserve        |
| Get customer bookings | Booking history             |
| Get owner bookings    | Garage reservations         |
| Get booking details   | View reservation            |
| Cancel booking        | Authorized cancellation     |
| Complete booking      | Backend lifecycle operation |
| Expire booking        | Scheduled backend operation |

### 21.4 Payment operations

| Operation          | Purpose                            |
| ------------------ | ---------------------------------- |
| Initialize payment | Create gateway transaction         |
| Verify payment     | Validate provider response         |
| Process webhook    | Receive gateway event              |
| Get payment status | Display transaction status         |
| Initiate refund    | Apply approved cancellation policy |

### 21.5 Review operations

| Operation          | Purpose                       |
| ------------------ | ----------------------------- |
| Submit review      | Create eligible review        |
| Get garage reviews | Display modal                 |
| Get booking review | Determine review state        |
| Update review      | Optional authorized operation |
| Delete review      | Controlled operation          |
| Refresh rating     | Automatic trigger operation   |

### 21.6 Recommended server-side functions

- `create_booking`
- `check_garage_availability`
- `cancel_booking`
- `expire_unpaid_bookings`
- `complete_finished_bookings`
- `verify_payment`
- `submit_booking_review`
- `recalculate_garage_rating`
- `find_nearby_garages`

These are proposed function names; the implementation should follow the existing database naming conventions.

### 21.7 Response behavior

Every operation must support:

- Success response.
- Validation error.
- Authentication error.
- Authorization error.
- Not-found response.
- Conflict response.
- Server failure.

#### Example error messages

- This garage is no longer available for the selected time.
- The booking end time must be after the start time.
- You are not authorized to edit this garage.
- Payment could not be verified.
- This booking is no longer eligible for cancellation.
- You have already reviewed this booking.

## 22. UI/UX Design Guidelines

### 22.1 Design philosophy

The interface should be:

- Modern
- Clean
- Minimal
- Purple-themed
- Mobile-first
- Easy to understand
- Consistent across web and mobile
- Light rather than dark
- Free from heavy glassmorphism

The visual direction should feel like a modern parking marketplace, combining the clarity of property-booking applications with a location-based experience.

### 22.2 Color palette

| Role | Hex |
| --- | --- |
| Primary | `#7C3AED` |
| Deep purple | `#5B21B6` |
| Violet | `#8B5CF6` |
| Lavender | `#C4B5FD` |
| Light lavender | `#EDE9FE` |
| Background | `#F8F7FC` |
| White | `#FFFFFF` |
| Text | `#1F2937` |
| Secondary text | `#6B7280` |
| Available | `#16A34A` |
| Full / error | `#DC2626` |
| Warning | `#D97706` |

#### Brand rules

- Purple is the primary brand color.
- Green is reserved for availability and successful states.
- Red is reserved for errors, full garages and cancellation.
- Yellow or amber is reserved for pending states.
- Use sufficient contrast for accessibility.

### 22.3 Gradient background

Use a soft purple and lavender gradient.

Suggested background direction:

> **Find parking near you.**  
> Discover, reserve and park with confidence.  
> *Search an area or location*  
> **[Find Parking]**

#### Gradient rules

- Use light gradients behind content.
- Keep cards white or near-white.
- Do not place strong gradients inside maps.
- Avoid dark glass cards.
- Avoid excessive blur.
- Keep forms readable.
- Use subtle gradients for primary promotional sections.

### 22.4 Typography

Suggested fonts:

- Inter
- Manrope
- Plus Jakarta Sans

Choose one primary font family and use it consistently.

| Element         | Mobile size |
| --------------- | ----------- |
| Page heading    | 24–28 px    |
| Section heading | 18–22 px    |
| Card title      | 16–18 px    |
| Body            | 14–16 px    |
| Caption         | 12–14 px    |
| Button          | 14–16 px    |

For Bengali localization, use a legible Bengali-compatible font.

### 22.5 Component styling

#### Cards

- White background.
- 16–20 px corner radius.
- Subtle shadow.
- Clean border.
- Consistent spacing.
- Minimal hover effect on web.
- No dark glassmorphism.

#### Buttons

- Primary: purple background, white text.
- Secondary: purple outline.
- Disabled: neutral gray.
- Destructive: red.
- Rounded corners.
- Visible loading state.

#### Inputs

- White or neutral background.
- Clear labels.
- Purple focus border.
- Validation messages.
- Appropriate keyboard type on mobile.

#### Modals

- White background.
- Rounded corners.
- Clear title.
- Close button.
- Scrollable content.
- Accessible interaction.
- Mobile bottom sheet where suitable.

### 22.6 Status design

| Status          | Color direction  |
| --------------- | ---------------- |
| Available       | Green            |
| Full            | Red              |
| Pending payment | Amber            |
| Confirmed       | Green or purple  |
| In progress     | Blue             |
| Completed       | Neutral or green |
| Cancelled       | Red              |
| Expired         | Gray             |

Color must not be the only status indicator; include text labels and icons.

### 22.7 Responsive design

#### Mobile

- Bottom tab navigation.
- One-column cards.
- Bottom sheets for map interactions.
- Full-width primary actions.
- Touch-friendly controls.

#### Tablet

- Adaptive two-column layout where appropriate.
- Larger map area.
- Flexible card grid.

#### Desktop

- Sidebar or top navigation.
- Multi-column card layout.
- Split map and list view.
- Wider dashboard analytics.

### 22.8 Language and currency

Initial language:

- English.

Future language:

- Bangla.

Currency requirements:

- Use BDT.
- Display ৳.
- Format values consistently.
- Never show USD or `$` unless a separate future feature explicitly supports another currency.

## 23. Application Screens

### 23.1 Authentication screens

- Splash screen
- Onboarding screen
- Login screen
- Registration screen
- Role selection
- Forgot password
- Email verification
- Profile completion

### 23.2 Customer screens

- Customer home
- Search parking
- Nearby garages
- Map screen
- Garage details
- Reviews popup
- Booking form
- Payment screen
- Booking confirmation
- My bookings
- Booking details
- Review submission
- Vehicle management
- Notifications
- Profile
- Settings

### 23.3 Owner screens

- Owner dashboard
- My garages
- Add garage
- Edit garage
- Garage location picker
- Garage image upload
- Manage bookings
- Booking details
- Earnings
- Reviews
- Notifications
- Profile
- Settings

### 23.4 Recommended mobile navigation

#### Customer bottom tabs

- Home
- Map
- Bookings
- Notifications
- Profile

#### Owner bottom tabs

- Dashboard
- Garages
- Bookings
- Earnings
- Profile

### 23.5 Screen-level acceptance requirements

| Screen          | Required outcome                   |
| --------------- | ---------------------------------- |
| Login           | Valid user can authenticate        |
| Registration    | Account and profile created        |
| Customer home   | Dynamic garages and suggestions    |
| Map             | Garage markers and user location   |
| Garage details  | Accurate listing information       |
| Booking         | Valid time and price calculation   |
| Payment         | Verified payment state             |
| My bookings     | Accurate status and actions        |
| Reviews         | Eligible review submission         |
| Add garage      | Required fields saved              |
| Edit garage     | Existing data loaded and updated   |
| Owner dashboard | Owner-specific dynamic information |

## 24. Security Requirements

### 24.1 Authentication security

- Use Supabase Auth.
- Use secure session handling.
- Protect sensitive routes.
- Validate current session.
- Support secure password recovery.
- Prevent unauthorized role changes.

### 24.2 Row Level Security

RLS must be enabled on sensitive tables.

#### Profiles

- Users can read and update authorized profile fields.
- Users cannot change protected role fields arbitrarily.
- Administrative access must be restricted.

#### Garages

- Public or authorized users may read active listings.
- Only garage owners can create authorized listings.
- Owners can update only their own garages.
- Owners cannot modify another owner's garages.

#### Bookings

- Customers can view their own bookings.
- Garage owners can view bookings for their garages.
- Customers can cancel only their own eligible bookings.
- Direct arbitrary status changes must be restricted.
- Sensitive transitions must use validated backend operations.

#### Reviews

- Public users may read published reviews.
- Eligible customers can create their own reviews.
- Duplicate or unauthorized reviews must be rejected.

#### Payments

- Customers can view their own authorized payment information.
- Garage owners can access only permitted settlement information.
- Payment confirmation must be server-controlled.

### 24.3 Secret management

Never expose:

- Supabase service-role key.
- Payment gateway secret.
- Webhook signing secret.
- Private API credentials.
- Administrative credentials.

Use environment variables and secure server-side functions.

### 24.4 Input validation

Validate:

- Text lengths.
- Numeric ranges.
- Coordinate values.
- File type.
- File size.
- Booking dates.
- Booking status transitions.
- Payment amount.
- Ownership.

### 24.5 Image security

- Restrict allowed file formats.
- Limit upload size.
- Generate safe storage paths.
- Avoid trusting user-provided file names.
- Configure appropriate storage access policies.
- Remove unused images according to policy.

### 24.6 Privacy requirements

- Collect only necessary information.
- Protect vehicle registration data.
- Do not publicly expose customer phone numbers.
- Do not expose private garage owner information unnecessarily.
- Limit location access.
- Define account deletion and data retention policies.
- Publish a privacy policy before public launch.

### 24.7 Audit requirements

Log important operations:

- Booking creation.
- Booking cancellation.
- Payment verification.
- Payment failure.
- Refund initiation.
- Garage ownership changes.
- Administrative actions.
- Failed automated jobs.

Logs must not expose sensitive secrets.

## 25. Non-Functional Requirements

### 25.1 Performance

Proposed MVP targets:

| Operation                    | Target                                                   |
| ---------------------------- | -------------------------------------------------------- |
| Standard page or screen load | Under 3 seconds under normal conditions                  |
| Garage list response         | Under 2 seconds for typical queries                      |
| Booking validation           | Under 2 seconds excluding network delays                 |
| Search interaction           | Responsive                                               |
| Map marker interaction       | Near-instant after loading                               |
| Rating update                | Immediately after successful transaction where practical |

These are engineering targets to validate through testing, not guaranteed production performance.

### 25.2 Scalability

The architecture should support future growth through:

- Database indexes.
- Geographic filtering.
- Pagination.
- Marker clustering.
- Image optimization.
- Caching.
- Modular services.
- Background processing.
- Efficient Realtime subscriptions.

### 25.3 Reliability

- Booking capacity must remain consistent.
- Payment verification must be repeatable safely.
- Scheduled jobs must tolerate repeated execution.
- Database transactions must protect critical operations.
- Failed operations must be recoverable.
- No dependency on an open client for lifecycle updates.

### 25.4 Maintainability

- Use TypeScript.
- Use reusable components.
- Organize features modularly.
- Maintain database migrations.
- Maintain generated database types.
- Use consistent naming conventions.
- Document important business logic.
- Review code through pull requests.

### 25.5 Usability

- Minimize steps required to book.
- Show clear loading states.
- Show helpful validation errors.
- Provide visible status labels.
- Avoid unnecessary navigation.
- Allow manual location selection.
- Support common mobile screen sizes.

### 25.6 Accessibility

- Adequate color contrast.
- Readable typography.
- Screen-reader labels.
- Touch targets of appropriate size.
- Keyboard navigation on web.
- Visible focus states.
- Status communicated through text and icons.

### 25.7 Compatibility

- Supported Android devices.
- Supported iOS devices.
- Current major desktop browsers.
- Responsive mobile web.
- Stable Expo SDK compatibility.
- Native functionality verified in actual builds.

### 25.8 Availability and recovery

- Define database backup policy.
- Maintain migration history.
- Separate development and production environments.
- Document recovery procedures.
- Monitor failed jobs.
- Monitor payment verification errors.

## 26. Error Handling

### 26.1 Authentication errors

| Error                    | User-facing response                           |
| ------------------------ | ---------------------------------------------- |
| Invalid credentials      | Email or password is incorrect                 |
| Email already registered | This email is already registered               |
| Session expired          | Please sign in again                           |
| Unauthorized role        | You do not have permission to access this page |

### 26.2 Garage errors

| Error                   | User-facing response             |
| ----------------------- | -------------------------------- |
| Missing name            | Enter a garage name              |
| Invalid price           | Enter a valid hourly price       |
| Invalid capacity        | Enter at least one parking space |
| Missing coordinates     | Select the garage location       |
| Invalid operating hours | Check opening and closing times  |
| Image upload failure    | Image upload failed. Try again   |
| Unauthorized edit       | You cannot edit this garage      |

### 26.3 Location errors

| Error             | User-facing response               |
| ----------------- | ---------------------------------- |
| Permission denied | Enable location or select manually |
| GPS unavailable   | Unable to detect location          |
| Location timeout  | Location request timed out         |
| No nearby garages | No garages found in this area      |

### 26.4 Booking errors

| Error                    | User-facing response                      |
| ------------------------ | ----------------------------------------- |
| Invalid time             | End time must be after start time         |
| Garage closed            | Garage is closed during selected time     |
| Capacity unavailable     | No parking is available for this period   |
| Booking conflict         | This parking space is no longer available |
| Booking expired          | Payment deadline has passed               |
| Cancellation unavailable | This booking can no longer be cancelled   |

### 26.5 Payment errors

| Error                | User-facing response                        |
| -------------------- | ------------------------------------------- |
| Payment failure      | Payment failed. Please try again            |
| Verification pending | Payment is being verified                   |
| Payment timeout      | Payment could not be confirmed              |
| Duplicate payment    | This payment is already being processed     |
| Late payment         | Booking expired before payment confirmation |

### 26.6 Review errors

| Error                | User-facing response                              |
| -------------------- | ------------------------------------------------- |
| Ineligible booking   | Review is available after paid booking completion |
| Duplicate review     | You have already reviewed this booking            |
| Invalid rating       | Select a rating between 1 and 5                   |
| Review fetch failure | Unable to load reviews                            |

### 26.7 Global UI states

Every data-dependent screen must handle:

- Loading
- Success
- Empty
- Error
- Offline or unavailable connection
- Retry action

## 27. Development Phases

#### Phase 1 — Project foundation

Objective: Establish a stable shared architecture.

#### Tasks

- Review existing Next.js project.
- Resolve Expo SDK and Metro compatibility.
- Configure React Native TypeScript project.
- Configure Expo Router.
- Connect mobile app to Supabase.
- Validate environment variables.
- Establish Git branch strategy.
- Set up linting and formatting.
- Generate database types.
- Create shared design tokens.
- Review existing database schema.
- Create missing migrations safely.

#### Deliverables

- Stable mobile project.
- Existing web project preserved.
- Shared Supabase connection.
- Documented development setup.
- Working authentication foundation.

#### Phase 2 — Authentication and roles

#### Tasks

- Login and registration.
- Customer role.
- Owner role.
- Profile creation.
- Session persistence.
- Protected navigation.
- RLS policies.
- Password recovery.
- Role-specific dashboard routing.

#### Deliverables

- Working customer account.
- Working garage owner account.
- Secure role restrictions.

#### Phase 3 — Garage management

#### Tasks

- Create garage form.
- Image upload.
- Address information.
- Opening and closing time.
- Amenities.
- Optional description.
- Location picker.
- GPS detection.
- Coordinate saving.
- Garage editing.
- Garage activation and deactivation.
- Owner garage list.

#### Deliverables

- Complete dynamic garage management.

#### Phase 4 — Map and discovery

#### Tasks

- Integrate map renderer.
- Configure OpenStreetMap-compatible tiles.
- Show all active garages.
- Custom P markers.
- Current location.
- Garage popup.
- Book from popup.
- Nearby discovery.
- Search and filtering.
- Distance calculation.
- Smart recommendations.

#### Deliverables

- Functional parking discovery experience.

#### Phase 5 — Booking system

#### Tasks

- Booking modal or screen.
- Date and time selection.
- Operating-hour validation.
- Price calculation.
- Capacity calculation.
- Atomic booking creation.
- Conflict prevention.
- Booking history.
- Cancellation.
- Booking completion.
- Automatic expiration.
- Availability synchronization.

#### Deliverables

- Reliable reservation lifecycle.

#### Phase 6 — Payment system

#### Tasks

- Select payment gateway.
- Configure sandbox.
- Initialize transaction.
- Verify payment server-side.
- Store transaction references.
- Handle payment failure.
- Handle late payments.
- Implement refund policy.
- Add payment status to dashboards.

#### Deliverables

- Verified payment flow suitable for testing.

#### Phase 7 — Reviews and ratings

#### Tasks

- Review eligibility.
- Persistent pending-review action.
- Review submission.
- Duplicate prevention.
- Review modal.
- Average rating calculation.
- Review count calculation.
- Database triggers.
- Existing review backfill.
- Rating display on garage cards.

#### Deliverables

- Verified customer review system.

#### Phase 8 — Dashboard and notifications

#### Tasks

- Customer booking dashboard.
- Owner booking dashboard.
- Owner earnings summary.
- In-app notifications.
- Push notifications where supported.
- Booking reminders.
- Payment reminders.
- Cancellation and completion notifications.

#### Deliverables

- Complete user and owner management experience.

#### Phase 9 — Testing and optimization

#### Tasks

- Functional testing.
- RLS testing.
- Booking concurrency testing.
- Payment testing.
- Review eligibility testing.
- GPS testing.
- Device testing.
- Performance optimization.
- Accessibility testing.
- Error handling.
- Fix regressions.

#### Deliverables

- Tested MVP release candidate.

#### Phase 10 — Deployment

#### Tasks

- Configure production environment.
- Review production database.
- Configure production payment gateway.
- Configure production map provider.
- Build Android application.
- Build iOS application when available.
- Deploy Next.js web application.
- Configure monitoring.
- Prepare store listing.
- Publish legal documentation.

#### Deliverables

- Production-ready release after approval.

### 27.1 Suggested development timeline

The following is a planning estimate for a small development team, not a fixed commitment.

| Phase                        | Estimated duration |
| ---------------------------- | ------------------ |
| Foundation                   | 1 week             |
| Authentication               | 1 week             |
| Garage management            | 1–2 weeks          |
| Maps and discovery           | 1–2 weeks          |
| Booking system               | 2 weeks            |
| Payment system               | 1–2 weeks          |
| Reviews and ratings          | 1 week             |
| Dashboards and notifications | 1–2 weeks          |
| Testing and deployment       | 2 weeks            |

Estimated MVP development: 11–15 weeks, depending on existing implementation quality, team size and external service approvals.

## 28. Testing and Acceptance Criteria

### 28.1 Authentication testing

| Test                           | Expected result                                       |
| ------------------------------ | ----------------------------------------------------- |
| Register customer              | Customer profile created                              |
| Register owner                 | Owner profile created                                 |
| Invalid password               | Error shown                                           |
| Access owner route as customer | Access denied                                         |
| Refresh session                | Session remains valid according to auth configuration |
| Unauthorized role change       | Rejected                                              |

### 28.2 Garage management testing

| Test                        | Expected result           |
| --------------------------- | ------------------------- |
| Create valid garage         | Garage saved              |
| Missing required field      | Validation shown          |
| Empty optional description  | Garage still saves        |
| Select amenities            | Amenities saved           |
| Select map marker           | Coordinates saved         |
| Edit own garage             | Changes saved             |
| Edit another owner's garage | Rejected                  |
| Click Edit button           | Correct edit screen opens |

### 28.3 Map testing

| Test                       | Expected result                    |
| -------------------------- | ---------------------------------- |
| Open map                   | Active garages displayed           |
| Available garage           | Purple P marker                    |
| Full garage                | Red P marker                       |
| Click marker               | Popup opens                        |
| Click Book Now             | Booking interface opens            |
| Allow location             | User marker displayed              |
| Deny location              | Manual selection remains available |
| Invalid garage coordinates | Garage handled safely              |

### 28.4 Booking testing

| Test                          | Expected result                  |
| ----------------------------- | -------------------------------- |
| Valid booking period          | Booking created                  |
| End before start              | Rejected                         |
| Garage closed                 | Rejected                         |
| Full garage                   | Rejected                         |
| Concurrent last-slot bookings | Only permitted capacity succeeds |
| Adjacent booking periods      | Allowed when capacity permits    |
| Cancel pending booking        | Capacity released                |
| Expired unpaid booking        | Status becomes expired           |
| Completed booking             | Capacity released                |

### 28.5 Payment testing

| Test                             | Expected result                               |
| -------------------------------- | --------------------------------------------- |
| Verified payment before deadline | Booking confirmed                             |
| Failed payment                   | Booking remains unpaid or fails appropriately |
| Duplicate callback               | No duplicate payment                          |
| Incorrect amount                 | Rejected                                      |
| Payment after expiration         | Reconciliation flow                           |
| Unpaid at deadline               | Booking expires                               |
| Refund required                  | Refund workflow recorded                      |

### 28.6 Review testing

| Test                    | Expected result                |
| ----------------------- | ------------------------------ |
| Paid completed booking  | Review button visible          |
| Unpaid booking          | Review unavailable             |
| Active booking          | Review unavailable             |
| Cancelled booking       | Review unavailable             |
| Submit valid review     | Review saved                   |
| Submit duplicate review | Rejected                       |
| Submit review           | Rating and count updated       |
| Delete review           | Rating and count recalculated  |
| Open View Reviews       | Popup opens without navigation |
| No reviews              | Empty state displayed          |

### 28.7 Security testing

- Test all RLS policies with multiple accounts.
- Test customer access to owner data.
- Test owner access to unrelated garages.
- Test direct booking status manipulation.
- Test direct payment status manipulation.
- Test duplicate review insertion.
- Test service-key exposure.
- Test file upload restrictions.
- Test unauthorized API calls.

### 28.8 Definition of done

A feature is complete only when:

- UI is implemented.
- Backend is connected.
- Validation works.
- Security is enforced.
- Loading and error states exist.
- Mobile and web behavior is tested where applicable.
- Database migration is documented.
- Acceptance tests pass.
- No critical regression is introduced.

## 29. Future Scope

### 29.1 Parking subscriptions

- Daily bookings
- Weekly bookings
- Monthly bookings
- Recurring parking reservations
- Subscription discounts

### 29.2 QR-based parking access

- Booking QR code
- Owner-side verification
- Check-in
- Check-out
- Usage confirmation

### 29.3 Smart notifications

- Booking starting soon
- Payment deadline reminder
- Parking almost full
- Nearby garage available
- Booking ending soon
- Review reminder

### 29.4 Navigation

- Route from current location to garage.
- Estimated travel distance.
- Estimated arrival time.
- External navigation integration.
- Traffic-aware routing.

### 29.5 Dynamic pricing

- Peak-hour pricing.
- Off-peak discounts.
- Demand-based pricing.
- Promotional offers.
- Owner-defined pricing schedules.

### 29.6 AI-powered recommendations

- Personalized garage suggestions.
- Historical booking patterns.
- Demand prediction.
- Parking availability forecasting.
- Intelligent pricing assistance.

### 29.7 Loyalty and rewards

- Parking reward points.
- Discount coupons.
- Referral rewards.
- Frequent-customer benefits.
- Free parking hours.

### 29.8 Advanced garage management

- Multiple garage management.
- Staff accounts.
- Garage access management.
- Parking slot-level assignment.
- Capacity schedules.
- Temporary closure calendar.
- Owner response to reviews.

### 29.9 IoT integration

- Parking occupancy sensors.
- Automatic entry gates.
- Smart parking cameras.
- Automatic check-in and check-out.
- Real-time physical occupancy monitoring.

### 29.10 Business expansion

- Shopping mall partnerships.
- Apartment management partnerships.
- Commercial parking operators.
- Corporate parking accounts.
- University partnerships.
- Expansion to other Bangladeshi cities.
- International payment support for future expansion.

## 30. Success Metrics

The project should be evaluated using measurable outcomes.

### 30.1 Customer metrics

- Registered customers.
- Monthly active users.
- Parking searches.
- Search-to-booking conversion.
- Completed bookings.
- Average booking duration.
- Repeat booking rate.
- Customer satisfaction.
- Average time required to find parking.

### 30.2 Owner metrics

- Registered garage owners.
- Active garage listings.
- Total listed parking capacity.
- Garage utilization rate.
- Average owner earnings.
- Owner retention.
- Average response or management time.

### 30.3 Platform metrics

- Total reservations.
- Payment success rate.
- Booking cancellation rate.
- Booking expiration rate.
- Review submission rate.
- Average garage rating.
- Booking conflict rate.
- Application error rate.
- Average API response time.

### 30.4 Suggested KPI formulas

#### Garage utilization rate

$$
\text{Utilization} = \frac{\text{Booked Space Hours}}{\text{Available Space Hours}} \times 100
$$

#### Booking conversion rate

$$
\text{Conversion} = \frac{\text{Completed Booking Creations}}{\text{Eligible Parking Searches}} \times 100
$$

The exact conversion definition should be standardized before analytics implementation.

#### Payment success rate

$$
\text{Payment Success} = \frac{\text{Verified Successful Payments}}{\text{Payment Attempts}} \times 100
$$

#### Review completion rate

$$
\text{Review Rate} = \frac{\text{Reviewed Eligible Bookings}}{\text{Total Eligible Completed Bookings}} \times 100
$$

### 30.5 Potential traffic impact measurement

To evaluate whether the platform reduces roadside parking pressure, collect evidence such as:

- Average parking search time before and after adoption.
- Number of completed off-street parking bookings.
- Garage utilization changes.
- User-reported parking difficulties.
- Location-specific observations.

Do not claim a specific congestion reduction without measured evidence.

## 31. Team Responsibilities

### 31.1 Project manager / product owner

Responsibilities:

- Define project scope.
- Prioritize features.
- Approve business rules.
- Coordinate team members.
- Approve payment and cancellation policies.
- Review milestones.
- Manage feedback.
- Maintain product backlog.

### 31.2 UI/UX designer

Responsibilities:

- Design mobile screens.
- Design web screens.
- Maintain purple design system.
- Create reusable components.
- Design user flows.
- Design empty and error states.
- Validate accessibility.
- Prepare responsive layouts.

### 31.3 React Native developer

Responsibilities:

- Build Expo mobile application.
- Implement Expo Router navigation.
- Implement mobile authentication.
- Integrate maps and GPS.
- Build booking screens.
- Build review screens.
- Implement mobile notifications.
- Test Android and iOS compatibility.
- Maintain TypeScript quality.

### 31.4 Next.js developer

Responsibilities:

- Maintain existing web application.
- Implement web garage management.
- Implement web booking experience.
- Integrate React Leaflet.
- Implement responsive layouts.
- Fix routing issues.
- Implement review modals.
- Maintain shared backend compatibility.

### 31.5 Backend / Supabase developer

Responsibilities:

- Design database schema.
- Create migrations.
- Implement RLS.
- Implement booking transactions.
- Implement scheduled lifecycle jobs.
- Implement rating triggers.
- Implement payment verification.
- Optimize queries.
- Maintain generated database types.
- Monitor database integrity.

### 31.6 QA engineer

Responsibilities:

- Create test cases.
- Test user roles.
- Test booking lifecycle.
- Test concurrency.
- Test payments.
- Test reviews.
- Test location permissions.
- Test multiple devices.
- Report and verify bug fixes.
- Maintain regression checklist.

### 31.7 DevOps / deployment responsibility

Responsibilities:

- Maintain environment separation.
- Configure deployment.
- Manage application builds.
- Configure secrets.
- Monitor errors.
- Maintain release process.
- Maintain backups and recovery procedures.

## 32. MVP Feature Priority

#### Must have — P0

- Customer and owner authentication.
- Role-based access.
- Garage creation and editing.
- Garage images.
- Operating hours.
- Amenities.
- Optional description.
- GPS location selection.
- Latitude and longitude storage.
- Garage map markers.
- Garage cards.
- Dynamic garage information.
- Booking creation.
- Time-based availability.
- Payment status.
- Customer cancellation.
- Automatic expiration.
- Automatic completion.
- Review eligibility.
- Review popup.
- Automatic ratings.
- BDT currency.
- Customer and owner dashboards.
- RLS security.

#### Should have — P1

- Vehicle management.
- Search and filters.
- Smart nearest and cheapest suggestions.
- Push notifications.
- Owner earnings dashboard.
- Multiple garage images.
- Booking status history.
- Refund workflow.
- Marker clustering.

#### Could have — P2

- Bangla localization.
- QR check-in.
- Weekly and monthly booking.
- Loyalty points.
- Coupons.
- Advanced analytics.
- Personalized recommendations.
- Multiple-role accounts.

#### Future — P3

- IoT occupancy sensors.
- Automatic gates.
- Predictive demand.
- Dynamic pricing.
- Corporate accounts.
- City-scale parking analytics.

## 33. Existing Issues and Technical Risks

The following items are based on the previously discussed project behavior and should be checked against the current codebase.

| Issue                         | Required action                                          |
| ----------------------------- | -------------------------------------------------------- |
| Expo Go compatibility error   | Align installed SDK and Expo Go                          |
| Metro TerminalReporter error  | Resolve dependency compatibility                         |
| Create garage page blank      | Inspect routing, rendering and runtime errors            |
| Edit garage redirects home    | Fix dynamic route and navigation                         |
| Reviews show zero             | Verify review relationships and aggregation              |
| Available spaces not restored | Replace unsafe counters with reliable capacity logic     |
| Review option missing         | Base visibility on completed paid booking without review |
| Missing opening hours         | Update form and database                                 |
| Missing amenities             | Add dynamic amenity selection                            |
| Missing optional description  | Add nullable field and form input                        |
| Dollar currency display       | Standardize BDT formatting                               |
| Booking from map              | Connect popup to booking workflow                        |
| Payment expiration            | Implement server-side scheduling                         |
| Rating triggers               | Ensure insert, update and delete are handled             |
| Unsafe role policies          | Enforce ownership and role authorization                 |

### 33.1 Important correction for previous implementation guidance

The team should not implement booking capacity by simply increasing `available_spaces` whenever a scheduled job runs. This can create incorrect capacity when jobs repeat or multiple bookings exist.

Likewise:

- A client-side `paid` status is not payment verification.
- A hidden owner button is not authorization.
- A frontend timer is not automatic expiration.
- A `review_given` boolean alone is not sufficient duplicate protection.
- Fetching all garages and filtering locally is not the preferred scalable approach.

Critical business rules must be enforced in the backend and database.

## 34. Business Rules Summary

| Rule ID | Business rule                                         |
| ------- | ----------------------------------------------------- |
| BR-001  | Only authorized owners can create garages             |
| BR-002  | Owners can edit only their own garages                |
| BR-003  | Published garages require valid coordinates           |
| BR-004  | Garage descriptions are optional                      |
| BR-005  | Prices are displayed in BDT                           |
| BR-006  | Booking must fall within valid operating hours        |
| BR-007  | Booking must not exceed available capacity            |
| BR-008  | Booking price is fixed at reservation time            |
| BR-009  | Payment must be completed before the deadline         |
| BR-010  | Unpaid bookings expire automatically                  |
| BR-011  | Customers can cancel eligible bookings                |
| BR-012  | Cancelled bookings release capacity                   |
| BR-013  | Completed bookings release capacity                   |
| BR-014  | Only paid completed bookings are review-eligible      |
| BR-015  | One booking permits one review                        |
| BR-016  | Pending review action remains visible until submitted |
| BR-017  | Garage rating updates automatically                   |
| BR-018  | Reviews open in a popup or bottom sheet               |
| BR-019  | Map markers support direct booking                    |
| BR-020  | Database is the source of truth for availability      |

## 35. Final Product Vision

Parking Lagbe will be a location-based garage-sharing marketplace where drivers can easily discover, compare and reserve parking while garage owners can monetize unused spaces through a centralized platform.

The final product should combine:

- A modern purple-themed interface.
- A soft gradient background.
- Clean white garage cards.
- OpenStreetMap-based parking discovery.
- Custom P parking markers.
- GPS-powered location selection.
- Smart nearest and cheapest recommendations.
- Time-aware parking availability.
- Secure role-based access.
- Automated booking lifecycle management.
- Verified payment processing.
- Reliable review and rating calculations.
- Customer and garage owner dashboards.
- A scalable Supabase backend.

The primary focus of the MVP should be correct booking availability, reliable payment status, secure ownership, and a simple parking experience before adding advanced AI or IoT functionality.

## 36. Product Decisions Requiring Team Approval

Before implementation is finalized, the team should agree on:

- Whether customer and owner roles can coexist in one account.
- Whether bookings use exact-duration or hourly-rounded billing.
- Whether payment deadline equals start time or includes a safety buffer.
- Cancellation and refund policy.
- Whether overnight garage schedules are supported in MVP.
- Whether garage listings require administrator approval.
- Which Bangladesh payment gateway will be used.
- Whether amenities use an array or normalized database tables.
- Whether the existing Next.js application remains customer-facing or becomes primarily an owner/admin portal.
- Which compatible Expo SDK and native map provider will be used.
- Whether garage availability is calculated dynamically or maintained through a carefully synchronized cache.
- Whether mobile and web projects use separate repositories or a monorepo.

Document note: This PDR is based on the project requirements discussed so far, not an audit of the current repository or Supabase schema. Recommended architecture, timelines and policies are proposals where final decisions have not yet been provided.

## 37. Final Deliverables Checklist

Before the project is considered complete, the developer team must deliver:

- React Native Expo mobile application using TSX
- Updated Next.js web application
- Shared Supabase backend
- PostgreSQL database migrations
- Secure authentication and role-based access
- Garage creation and editing system
- OpenStreetMap-based location picker
- Live location detection
- Custom parking markers
- Dynamic garage cards
- Parking Lagbe recommendations
- Secure booking and availability system
- Automatic booking expiration and completion
- Payment integration
- Cancellation management
- Review popup and rating system
- Customer dashboard
- Garage owner dashboard
- Purple gradient design system
- Responsive layouts
- Security policies
- Tested production build
- Developer setup documentation
- Database ER diagram and schema documentation
- Deployment documentation

Document classification: Product Design & Requirements Document (PDR) Intended audience: Project owner, UI/UX designers, frontend developers, React Native developers, backend developers and QA team.

This document can serve as the master project specification for your entire Parking Lagbe development team, with implementation tasks created from each functional requirement.
