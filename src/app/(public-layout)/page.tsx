import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Car,
  QrCode,
  Smartphone,
  CheckCircle,
  ArrowRight,
  BarChart3,
  MapPin,
  Rocket,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <Badge className="mb-4 bg-blue-100 text-blue-800 hover:bg-blue-100">
            🚀 Revolutionizing Vehicle Rentals
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-orange-500  to-purple-500 bg-clip-text text-transparent">
            Book, Scan, Drive
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto">
            The simplest way to rent a vehicle. Browse the fleet, book
            instantly, and pick up with a QR code.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button asChild size="lg">
              <Link href="/demo">
                Demo
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/register">
                Create an account
              </Link>
            </Button>
          </div>

          {/* Hero Image/Demo */}
          <div className="relative max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-2xl p-8 border">
              <div className="grid md:grid-cols-3 gap-8 items-center">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Smartphone className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="font-semibold mb-2">Book Online</h3>
                  <p className="text-sm text-gray-600">
                    Find and reserve your perfect vehicle
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <QrCode className="w-8 h-8 text-purple-600" />
                  </div>
                  <h3 className="font-semibold mb-2">Get QR Code</h3>
                  <p className="text-sm text-gray-600">
                    Receive instant booking confirmation
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Car className="w-8 h-8 text-green-600" />
                  </div>
                  <h3 className="font-semibold mb-2">Drive Away</h3>
                  <p className="text-sm text-gray-600">
                    Staff scans, you&lsquo;re ready to go!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How Renta Works
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Book a vehicle and pick it up with a QR code
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-16">
            {/* For Renters */}
            <div>
              <h3 className="text-2xl font-bold mb-8 text-center">
                For Renters
              </h3>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Browse & Book</h4>
                    <p className="text-gray-600">
                      Find the perfect vehicle, check availability, and book
                      instantly with just a few clicks.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Receive QR Code</h4>
                    <p className="text-gray-600">
                      Get your unique QR code confirmation immediately after
                      booking. No waiting, no paperwork.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Quick Pickup</h4>
                    <p className="text-gray-600">
                      Visit the pickup point, show your QR code, and drive away.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Pickup */}
            <div>
              <h3 className="text-2xl font-bold mb-8 text-center">
                At pickup
              </h3>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Arrive at pickup</h4>
                    <p className="text-gray-600">
                      The fleet is managed in one place. Come to the pickup
                      point shown on the vehicle.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Show your QR code</h4>
                    <p className="text-gray-600">
                      Your booking stays on your account, and the confirmation
                      is ready to show at pickup.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Drive away</h4>
                    <p className="text-gray-600">
                      Staff scans the QR code to confirm the booking, then you
                      can leave with the vehicle.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Powerful Features
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Everything you need to manage vehicle rentals efficiently
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <QrCode className="w-6 h-6 text-blue-600" />
                </div>
                <CardTitle>QR Code Technology</CardTitle>
                <CardDescription>
                  Instant booking confirmation and seamless pickup process with
                  secure QR codes
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6 text-purple-600" />
                </div>
                <CardTitle>Admin dashboard</CardTitle>
                <CardDescription>
                  Comprehensive analytics, booking management, and revenue
                  tracking in one place
                </CardDescription>
              </CardHeader>
            </Card>

            {/* <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <Calendar className="w-6 h-6 text-green-600" />
                </div>
                <CardTitle>Smart Scheduling</CardTitle>
                <CardDescription>
                  Automated availability management and booking conflict
                  prevention
                </CardDescription>
              </CardHeader>
            </Card> */}

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mb-4">
                  <Rocket className="w-6 h-6 text-yellow-600" />
                </div>
                <CardTitle>Open Source</CardTitle>
                <CardDescription>
                  Fully transparent and community-driven. Contribute, customize,
                  and deploy your own rental platform with our open source
                  codebase.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                  <MapPin className="w-6 h-6 text-red-600" />
                </div>
                <CardTitle>Pickup location</CardTitle>
                <CardDescription>
                  GPS pickup point so renters can find the vehicle
                </CardDescription>
              </CardHeader>
            </Card>

            {/* <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-indigo-600" />
                </div>
                <CardTitle>Instant Notifications (Soon)</CardTitle>
                <CardDescription>
                  Real-time updates for bookings, confirmations, and important
                  alerts
                </CardDescription>
              </CardHeader>
            </Card> */}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                Why Use Renta?
              </h2>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <CheckCircle className="w-6 h-6 text-green-600 mt-1" />
                  <div>
                    <h3 className="font-semibold mb-2">No Paperwork Hassle</h3>
                    <p className="text-gray-600">
                      Skip the lengthy forms and documentation. Our QR code
                      system eliminates paperwork entirely.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <CheckCircle className="w-6 h-6 text-green-600 mt-1" />
                  <div>
                    <h3 className="font-semibold mb-2">Instant Confirmation</h3>
                    <p className="text-gray-600">
                      Get immediate booking confirmation and start your rental
                      process within minutes.
                    </p>
                  </div>
                </div>
                {/* <div className="flex items-start space-x-4">
                  <CheckCircle className="w-6 h-6 text-green-600 mt-1" />
                  <div>
                    <h3 className="font-semibold mb-2">Secure & Reliable</h3>
                    <p className="text-gray-600">
                      Bank-level security with encrypted transactions and
                      verified user profiles.
                    </p>
                  </div>
                </div> */}
                {/* <div className="flex items-start space-x-4">
                  <CheckCircle className="w-6 h-6 text-green-600 mt-1" />
                  <div>
                    <h3 className="font-semibold mb-2">24/7 Support</h3>
                    <p className="text-gray-600">
                      Round-the-clock customer support to help you with any
                      questions or issues.
                    </p>
                  </div>
                </div> */}
              </div>
            </div>
            <div className="bg-gradient-to-br from-orange-100 to-purple-100 rounded-2xl p-8">
              <div className="text-center">
                <div className="relative w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Image src={"/logos/renta-logo.svg"} alt="renta-logo" fill />
                </div>
                <h3 className="text-2xl font-bold mb-4">
                  🚀 Join the Renta Community
                </h3>
                <p className="mb-6">
                  Book, Scan, and Drive - It&lsquo;s that Simple.
                </p>
                {/* <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-blue-600">10K+</div>
                    <div className="text-sm text-gray-600">Active Users</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600">
                      5K+
                    </div>
                    <div className="text-sm text-gray-600">Vehicles Listed</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600">
                      50K+
                    </div>
                    <div className="text-sm text-gray-600">
                      Successful Rentals
                    </div>
                  </div>
                </div> */}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="open-source" className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              100% Open Source
            </h2>
            <p className="text-xl text-gray-600">
              Renta is free and open source. Access the codebase, deploy your
              own instance, or contribute to the project and help shape the
              future of vehicle rentals.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <Card className="border-2 border-gray-200">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl">Get the Code</CardTitle>
                <div className="text-3xl font-bold mt-4">Free Forever</div>
                <CardDescription>
                  Clone, self-host, and customize for your needs.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    MIT Licensed
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    No vendor lock-in
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    Full feature access
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    Community support
                  </li>
                </ul>
                <Button asChild className="w-full mt-6" variant="link">
                  <Link
                    href="https://github.com/raishudesu/renta-frontend"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Renta Frontend on GitHub
                  </Link>
                </Button>
                <Button asChild className="w-full mt-2" variant="link">
                  <Link
                    href="https://github.com/raishudesu/renta-backend"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Renta Backend on GitHub
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-2 border-blue-500 relative">
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-blue-500">Contribute</Badge>
              </div>
              <CardHeader className="text-center">
                <CardTitle className="text-2xl">Join Development</CardTitle>
                <div className="text-3xl font-bold mt-4">Community Driven</div>
                <CardDescription>
                  Help improve Renta and shape its roadmap.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    Open issues & discussions
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    Submit pull requests
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    Feature suggestions welcome
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    Contributor recognition
                  </li>
                </ul>
                <Button asChild className="w-full mt-6">
                  <Link
                    href="https://github.com/raishudesu"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Visit Developer
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-orange-400 to-purple-600 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Transform Vehicle Rental Business?
          </h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto opacity-90">
            Browse the fleet, book, and pick up with a QR code.
          </p>
          <Button asChild size="lg" variant="secondary">
            <Link href="/demo">Open the demo</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
